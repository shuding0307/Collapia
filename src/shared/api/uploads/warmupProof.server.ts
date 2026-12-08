import 'server-only';

import sharp from 'sharp';

import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';

import {
  hasImageSignature,
  MAX_INPUT_PIXELS,
  type UploadFailure,
  type UploadResult,
} from './image.server';
import {
  isWarmupProofMimeType,
  isWarmupProofPath,
  WARMUP_PROOF_EXTENSIONS,
  WARMUP_PROOF_MAX_BYTES,
} from './warmupProof';

const BUCKET = 'warmup-proofs';
// 긴 변 기준 최대 크기. 계정 화면 캡처를 읽기에 충분하고 용량은 줄인다.
const PROOF_MAX_SIDE = 2048;
// 볼 때 만드는 서명 URL 의 유효 시간 (SECURITY 4장: 10분)
const VIEW_URL_SECONDS = 600;

// 1단계: 그 협업 폴더에 한 번만 쓸 수 있는 업로드 토큰을 준다. Storage 정책이 그 협업의 크리에이터에게만 발급한다.
// TODO(10단계): 레이트리밋 (사용자당 분당 횟수).
export async function signWarmupProofUpload(input: {
  collaborationId: string;
  contentType: string;
  size: number;
}): Promise<UploadResult<{ path: string; token: string }>> {
  if (!isWarmupProofMimeType(input.contentType)) return { ok: false, reason: 'INVALID_TYPE' };
  if (!Number.isFinite(input.size) || input.size <= 0 || input.size > WARMUP_PROOF_MAX_BYTES) {
    return { ok: false, reason: 'TOO_LARGE' };
  }
  const path = `${input.collaborationId}/${crypto.randomUUID()}.${WARMUP_PROOF_EXTENSIONS[input.contentType]}`;
  if (!isWarmupProofPath(path, input.collaborationId)) return { ok: false, reason: 'FORBIDDEN' };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, reason: 'FORBIDDEN' };
  return { ok: true, data: { path: data.path, token: data.token } };
}

// 3단계: 올라간 파일을 검증하고 정리한다. 매직 바이트 확인 → 긴 변 2048px webp 로 다시 만들기(EXIF 위치 정보 등 메타데이터 제거) → 새 경로에 저장 → 원본 삭제.
// 올린 파일을 서버가 읽고 지워야 해서 service role 을 쓴다 (SECURITY 3장). 그 전에 로그인한 사람이 그 협업의 크리에이터인지 확인한다.
export async function completeWarmupProofUpload(
  userId: string,
  path: string,
): Promise<UploadResult<{ path: string }>> {
  const collaborationId = path.split('/')[0] ?? '';
  if (!isWarmupProofPath(path, collaborationId)) return { ok: false, reason: 'FORBIDDEN' };
  const supabase = await createSupabaseServerClient();
  const { data: collaboration } = await supabase
    .from('collaborations')
    .select('id')
    .eq('id', collaborationId)
    .eq('creator_id', userId)
    .maybeSingle();
  if (!collaboration) return { ok: false, reason: 'FORBIDDEN' };

  const storage = createSupabaseAdminClient().storage.from(BUCKET);
  const { data: blob, error } = await storage.download(path);
  if (error || !blob) return { ok: false, reason: 'INVALID_IMAGE' };

  const reject = async (reason: UploadFailure): Promise<UploadResult<never>> => {
    await storage.remove([path]);
    return { ok: false, reason };
  };

  if (blob.size > WARMUP_PROOF_MAX_BYTES) return reject('TOO_LARGE');
  const input = Buffer.from(await blob.arrayBuffer());
  if (!hasImageSignature(input)) return reject('INVALID_IMAGE');

  let output: Buffer;
  try {
    output = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize(PROOF_MAX_SIDE, PROOF_MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
  } catch {
    return reject('INVALID_IMAGE');
  }

  const finalPath = `${collaborationId}/${crypto.randomUUID()}.webp`;
  const { error: uploadError } = await storage.upload(finalPath, output, {
    contentType: 'image/webp',
  });
  if (uploadError) return reject('INTERNAL');
  await storage.remove([path]);
  return { ok: true, data: { path: finalPath } };
}

// 볼 때: 인증 사진의 서명 URL (10분). Storage 정책이 그 협업의 크리에이터·브랜드 멤버에게만 만들어 준다. 실패한 사진은 빈 값.
export async function signWarmupProofUrls(paths: string[]): Promise<(string | null)[]> {
  if (paths.length === 0) return [];
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.storage.from(BUCKET).createSignedUrls(paths, VIEW_URL_SECONDS);
  return paths.map((path) => data?.find((item) => item.path === path)?.signedUrl ?? null);
}
