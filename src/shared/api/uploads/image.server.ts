import 'server-only';

export type UploadFailure =
  'INVALID_TYPE' | 'TOO_LARGE' | 'INVALID_IMAGE' | 'FORBIDDEN' | 'INTERNAL';
export type UploadResult<T> = { ok: true; data: T } | { ok: false; reason: UploadFailure };

// sharp 가 읽을 최대 픽셀 수 (압축 폭탄 방지)
export const MAX_INPUT_PIXELS = 40_000_000;

// 파일 맨 앞 몇 바이트(매직 바이트)로 실제 이미지 종류를 확인한다. 확장자·MIME 은 속일 수 있다.
export function hasImageSignature(bytes: Uint8Array) {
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
