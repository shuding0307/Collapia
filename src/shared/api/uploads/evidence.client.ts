'use client';

import { EVIDENCE_MAX_BYTES, isEvidenceMimeType } from './evidence';
import { uploadImage, type ImageUploadError } from './image.client';

// 인증 증빙 올리기: 형식·크기 1차 확인 → 그 브랜드 폴더에 업로드 (image.client). 이미지·PDF.
export async function uploadEvidence(
  file: File,
  orgId: string,
): Promise<{ path: string } | { preview: true } | { error: ImageUploadError }> {
  if (!isEvidenceMimeType(file.type)) return { error: 'INVALID_TYPE' };
  if (file.size > EVIDENCE_MAX_BYTES) return { error: 'TOO_LARGE' };
  return uploadImage(file, { kind: 'evidence', bucket: 'verification', orgId });
}
