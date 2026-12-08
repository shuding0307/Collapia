import 'server-only';

import sharp from 'sharp';

import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';

import {
  hasImageSignature,
  MAX_INPUT_PIXELS,
  type UploadFailure,
  type UploadResult,
} from './image.server';

// 긴 변 기준 최대 크기
const IMAGE_MAX_SIDE = 2048;

function hasPdfSignature(bytes: Uint8Array) {
  // "%PDF-"
  return [0x25, 0x50, 0x44, 0x46, 0x2d].every((byte, index) => bytes[index] === byte);
}

// 올라간 이미지·PDF 를 검증하고 정리한다 (채팅 첨부·인증 증빙 공용). 매직 바이트로 실제 형식 확인.
// 이미지는 긴 변 2048px webp 로 다시 만들어(EXIF 위치 정보 등 메타데이터 제거) 같은 폴더의 새 경로에 저장하고 원본을 지운다.
// PDF 는 확인만 하고 그대로 둔다. 서버가 읽고 지워야 해서 service role 을 쓴다 — 부르는 쪽이 경로의 주인인지 먼저 확인한다.
export async function cleanUploadedDocument(
  bucket: string,
  path: string,
  maxBytes: number,
): Promise<UploadResult<{ path: string }>> {
  const storage = createSupabaseAdminClient().storage.from(bucket);
  const { data: blob, error } = await storage.download(path);
  if (error || !blob) return { ok: false, reason: 'INVALID_IMAGE' };

  const reject = async (reason: UploadFailure): Promise<UploadResult<never>> => {
    await storage.remove([path]);
    return { ok: false, reason };
  };

  if (blob.size > maxBytes) return reject('TOO_LARGE');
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

  const folder = path.split('/')[0] ?? '';
  const finalPath = `${folder}/${crypto.randomUUID()}.webp`;
  const { error: uploadError } = await storage.upload(finalPath, output, {
    contentType: 'image/webp',
  });
  if (uploadError) return reject('INTERNAL');
  await storage.remove([path]);
  return { ok: true, data: { path: finalPath } };
}
