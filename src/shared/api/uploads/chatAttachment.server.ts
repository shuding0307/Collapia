import 'server-only';

import sharp from 'sharp';

import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';

import {
  CHAT_FILE_EXTENSIONS,
  CHAT_FILE_MAX_BYTES,
  isChatFileMimeType,
  isChatFilePath,
} from './chatAttachment';
import {
  hasImageSignature,
  MAX_INPUT_PIXELS,
  type UploadFailure,
  type UploadResult,
} from './image.server';

const BUCKET = 'chat-attachments';
// 긴 변 기준 최대 크기
const IMAGE_MAX_SIDE = 2048;
// 볼 때 만드는 서명 URL 의 유효 시간 (SECURITY 4장: 채팅 첨부 10분)
const VIEW_URL_SECONDS = 600;

function hasPdfSignature(bytes: Uint8Array) {
  // "%PDF-"
  return [0x25, 0x50, 0x44, 0x46, 0x2d].every((byte, index) => bytes[index] === byte);
}

// 1단계: 그 대화방 폴더에 한 번만 쓸 수 있는 업로드 토큰을 준다. Storage 정책이 그 방 참여자에게만 발급한다.
// TODO(10단계): 레이트리밋 (사용자당 분당 횟수).
export async function signChatAttachmentUpload(input: {
  conversationId: string;
  contentType: string;
  size: number;
}): Promise<UploadResult<{ path: string; token: string }>> {
  if (!isChatFileMimeType(input.contentType)) return { ok: false, reason: 'INVALID_TYPE' };
  if (!Number.isFinite(input.size) || input.size <= 0 || input.size > CHAT_FILE_MAX_BYTES) {
    return { ok: false, reason: 'TOO_LARGE' };
  }
  const path = `${input.conversationId}/${crypto.randomUUID()}.${CHAT_FILE_EXTENSIONS[input.contentType]}`;
  if (!isChatFilePath(path, input.conversationId)) return { ok: false, reason: 'FORBIDDEN' };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, reason: 'FORBIDDEN' };
  return { ok: true, data: { path: data.path, token: data.token } };
}

// 3단계: 올라간 파일을 검증하고 정리한다. 매직 바이트로 실제 형식 확인.
// 이미지는 긴 변 2048px webp 로 다시 만들어(EXIF 위치 정보 등 메타데이터 제거) 새 경로에 저장하고 원본을 지운다. PDF 는 확인만 하고 그대로 둔다.
// 올린 파일을 서버가 읽고 지워야 해서 service role 을 쓴다 (SECURITY 3장). 그 전에 로그인한 사람이 그 방 참여자인지 확인한다.
export async function completeChatAttachmentUpload(
  path: string,
): Promise<UploadResult<{ path: string }>> {
  const conversationId = path.split('/')[0] ?? '';
  if (!isChatFilePath(path, conversationId)) return { ok: false, reason: 'FORBIDDEN' };
  const supabase = await createSupabaseServerClient();
  const { data: conversation } = await supabase
    .from('conversations')
    .select('id')
    .eq('id', conversationId)
    .maybeSingle();
  if (!conversation) return { ok: false, reason: 'FORBIDDEN' };

  const storage = createSupabaseAdminClient().storage.from(BUCKET);
  const { data: blob, error } = await storage.download(path);
  if (error || !blob) return { ok: false, reason: 'INVALID_IMAGE' };

  const reject = async (reason: UploadFailure): Promise<UploadResult<never>> => {
    await storage.remove([path]);
    return { ok: false, reason };
  };

  if (blob.size > CHAT_FILE_MAX_BYTES) return reject('TOO_LARGE');
  const input = Buffer.from(await blob.arrayBuffer());
  if (path.endsWith('.pdf')) {
    return hasPdfSignature(input) ? { ok: true, data: { path } } : reject('INVALID_IMAGE');
  }
  if (!hasImageSignature(input)) return reject('INVALID_IMAGE');

  let output: Buffer;
  try {
    output = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize(IMAGE_MAX_SIDE, IMAGE_MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
  } catch {
    return reject('INVALID_IMAGE');
  }

  const finalPath = `${conversationId}/${crypto.randomUUID()}.webp`;
  const { error: uploadError } = await storage.upload(finalPath, output, {
    contentType: 'image/webp',
  });
  if (uploadError) return reject('INTERNAL');
  await storage.remove([path]);
  return { ok: true, data: { path: finalPath } };
}

// 볼 때: 첨부의 서명 URL (10분). Storage 정책이 그 방 참여자에게만 만들어 준다. 실패한 파일은 빈 값.
export async function signChatAttachmentUrls(paths: string[]): Promise<(string | null)[]> {
  if (paths.length === 0) return [];
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.storage.from(BUCKET).createSignedUrls(paths, VIEW_URL_SECONDS);
  return paths.map((path) => data?.find((item) => item.path === path)?.signedUrl ?? null);
}
