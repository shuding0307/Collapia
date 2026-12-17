import 'server-only';

import sharp from 'sharp';

import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';

import {
  FEEDBACK_SHOT_EXTENSIONS,
  FEEDBACK_SHOT_MAX_BYTES,
  isFeedbackShotMimeType,
  isFeedbackShotPath,
} from './feedbackShot';
import {
  hasImageSignature,
  MAX_INPUT_PIXELS,
  type UploadFailure,
  type UploadResult,
} from './image.server';

const BUCKET = 'feedback-attachments';
const SHOT_MAX_SIDE = 2048;
// 운영팀이 볼 때 만드는 서명 URL 의 유효 시간 (증빙과 같은 5분, SECURITY 4장)
const VIEW_URL_SECONDS = 300;

// 1단계: 내 폴더에 한 번만 쓸 수 있는 업로드 토큰. Storage 정책이 본인 폴더에만 발급한다.
export async function signFeedbackShotUpload(
  userId: string,
  input: { contentType: string; size: number },
): Promise<UploadResult<{ path: string; token: string }>> {
  if (!isFeedbackShotMimeType(input.contentType)) return { ok: false, reason: 'INVALID_TYPE' };
  if (!Number.isFinite(input.size) || input.size <= 0 || input.size > FEEDBACK_SHOT_MAX_BYTES) {
    return { ok: false, reason: 'TOO_LARGE' };
  }
  const path = `${userId}/${crypto.randomUUID()}.${FEEDBACK_SHOT_EXTENSIONS[input.contentType]}`;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, reason: 'FORBIDDEN' };
  return { ok: true, data: { path: data.path, token: data.token } };
}

// 3단계: 매직 바이트 확인 → 긴 변 2048px webp 로 다시 만들기(EXIF 등 메타데이터 제거) → 새 경로에 저장 → 원본 삭제.
// 보낸 사람은 이 버킷을 읽을 수 없어서 service role 로 읽고 쓴다. 그 전에 경로가 본인 폴더인지 확인한다.
export async function completeFeedbackShotUpload(
  userId: string,
  path: string,
): Promise<UploadResult<{ path: string }>> {
  if (!isFeedbackShotPath(path, userId)) return { ok: false, reason: 'FORBIDDEN' };
  const storage = createSupabaseAdminClient().storage.from(BUCKET);
  const { data: blob, error } = await storage.download(path);
  if (error || !blob) return { ok: false, reason: 'INVALID_IMAGE' };

  const reject = async (reason: UploadFailure): Promise<UploadResult<never>> => {
    await storage.remove([path]);
    return { ok: false, reason };
  };

  if (blob.size > FEEDBACK_SHOT_MAX_BYTES) return reject('TOO_LARGE');
  const input = Buffer.from(await blob.arrayBuffer());
  if (!hasImageSignature(input)) return reject('INVALID_IMAGE');

  let output: Buffer;
  try {
    output = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize(SHOT_MAX_SIDE, SHOT_MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
  } catch {
    return reject('INVALID_IMAGE');
  }

  const finalPath = `${userId}/${crypto.randomUUID()}.webp`;
  const { error: uploadError } = await storage.upload(finalPath, output, {
    contentType: 'image/webp',
  });
  if (uploadError) return reject('INTERNAL');
  await storage.remove([path]);
  return { ok: true, data: { path: finalPath } };
}

// 운영팀이 볼 때: 스크린샷 서명 URL (5분). 관리자 화면에서만 부른다 (부르는 쪽이 관리자인지 먼저 확인한다).
export async function signFeedbackShotUrls(paths: string[]): Promise<(string | null)[]> {
  if (paths.length === 0) return [];
  const { data } = await createSupabaseAdminClient()
    .storage.from(BUCKET)
    .createSignedUrls(paths, VIEW_URL_SECONDS);
  return paths.map((path) => data?.find((item) => item.path === path)?.signedUrl ?? null);
}
