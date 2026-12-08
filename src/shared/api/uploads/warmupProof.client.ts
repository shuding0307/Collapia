'use client';

import { uploadImage, type ImageUploadError } from './image.client';
import { isWarmupProofMimeType, WARMUP_PROOF_MAX_BYTES } from './warmupProof';

// 웜업 인증 사진 올리기: 형식·크기 1차 확인 → 그 협업 폴더에 업로드 (image.client)
export async function uploadWarmupProof(
  file: File,
  collaborationId: string,
): Promise<{ path: string } | { preview: true } | { error: ImageUploadError }> {
  if (!isWarmupProofMimeType(file.type)) return { error: 'INVALID_TYPE' };
  if (file.size > WARMUP_PROOF_MAX_BYTES) return { error: 'TOO_LARGE' };
  return uploadImage(file, { kind: 'warmup', bucket: 'warmup-proofs', collaborationId });
}
