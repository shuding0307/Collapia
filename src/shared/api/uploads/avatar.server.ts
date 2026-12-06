import 'server-only';

import sharp from 'sharp';

import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';

import { AVATAR_EXTENSIONS, AVATAR_MAX_BYTES, isAvatarMimeType, isOwnAvatarPath } from './avatar';

export type UploadFailure =
  'INVALID_TYPE' | 'TOO_LARGE' | 'INVALID_IMAGE' | 'FORBIDDEN' | 'INTERNAL';
export type UploadResult<T> = { ok: true; data: T } | { ok: false; reason: UploadFailure };

const AVATAR_SIZE = 512;
const MAX_INPUT_PIXELS = 40_000_000;

// 1단계: 서버가 경로를 정해 한 번만 쓸 수 있는 업로드 토큰을 준다. 로그인한 본인 폴더에만 발급된다 (API 5장).
// TODO(10단계): 레이트리밋 (사용자당 분당 횟수).
export async function signAvatarUpload(
  userId: string,
  input: { contentType: string; size: number },
): Promise<UploadResult<{ path: string; token: string }>> {
  if (!isAvatarMimeType(input.contentType)) return { ok: false, reason: 'INVALID_TYPE' };
  if (!Number.isFinite(input.size) || input.size <= 0 || input.size > AVATAR_MAX_BYTES) {
    return { ok: false, reason: 'TOO_LARGE' };
  }
  const path = `${userId}/${crypto.randomUUID()}.${AVATAR_EXTENSIONS[input.contentType]}`;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage.from('avatars').createSignedUploadUrl(path);
  if (error || !data) return { ok: false, reason: 'FORBIDDEN' };
  return { ok: true, data: { path: data.path, token: data.token } };
}

// 파일 맨 앞 몇 바이트(매직 바이트)로 실제 이미지 종류를 확인한다. 확장자·MIME 은 속일 수 있다.
function hasImageSignature(bytes: Uint8Array) {
  const startsWith = (...sig: number[]) => sig.every((byte, index) => bytes[index] === byte);
  const isJpeg = startsWith(0xff, 0xd8, 0xff);
  const isPng = startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
  const isWebp =
    startsWith(0x52, 0x49, 0x46, 0x46) &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;
  return isJpeg || isPng || isWebp;
}

// 3단계: 올라간 파일을 검증하고 정리한다. 매직 바이트 확인 → 정사각형 512px webp 로 다시 만들기(EXIF 위치 정보 등 메타데이터 제거) → 새 경로에 저장 → 원본 삭제.
// 올린 파일을 서버가 읽고 지워야 해서 service role 을 쓴다 (SECURITY 3장). 경로가 본인 폴더인지 먼저 확인한다.
export async function completeAvatarUpload(
  userId: string,
  path: string,
): Promise<UploadResult<{ path: string }>> {
  if (!isOwnAvatarPath(path, userId)) return { ok: false, reason: 'FORBIDDEN' };
  const storage = createSupabaseAdminClient().storage.from('avatars');

  const { data: blob, error } = await storage.download(path);
  if (error || !blob) return { ok: false, reason: 'INVALID_IMAGE' };

  const reject = async (reason: UploadFailure): Promise<UploadResult<never>> => {
    await storage.remove([path]);
    return { ok: false, reason };
  };

  if (blob.size > AVATAR_MAX_BYTES) return reject('TOO_LARGE');
  const input = Buffer.from(await blob.arrayBuffer());
  if (!hasImageSignature(input)) return reject('INVALID_IMAGE');

  let output: Buffer;
  try {
    output = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize(AVATAR_SIZE, AVATAR_SIZE, { fit: 'cover' })
      .webp({ quality: 85 })
      .toBuffer();
  } catch {
    return reject('INVALID_IMAGE');
  }

  const finalPath = `${userId}/${crypto.randomUUID()}.webp`;
  const { error: uploadError } = await storage.upload(finalPath, output, {
    contentType: 'image/webp',
    cacheControl: '31536000',
  });
  if (uploadError) return reject('INTERNAL');
  await storage.remove([path]);
  return { ok: true, data: { path: finalPath } };
}

// 더 이상 안 쓰는 사진을 지운다 (바꾸거나 지울 때). 실패해도 사용자 흐름은 막지 않는다 — 남은 파일은 정리 작업(cleanup-files)이 치운다.
export async function removeAvatarFile(userId: string, path: string | null) {
  if (!path || !isOwnAvatarPath(path, userId)) return;
  await createSupabaseAdminClient().storage.from('avatars').remove([path]);
}
