'use client';

import { uploadImage, type ImageUploadError } from './image.client';
import { isJobAttachmentMimeType, JOB_ATTACHMENT_MAX_BYTES } from './jobAttachment';

// 공고 첨부 올리기: 형식·크기 1차 확인 → 그 브랜드 폴더에 업로드 (image.client). 이미지·PDF.
export async function uploadJobAttachment(
  file: File,
  orgId: string,
): Promise<{ path: string } | { preview: true } | { error: ImageUploadError }> {
  if (!isJobAttachmentMimeType(file.type)) return { error: 'INVALID_TYPE' };
  if (file.size > JOB_ATTACHMENT_MAX_BYTES) return { error: 'TOO_LARGE' };
  return uploadImage(file, { kind: 'jobAttachment', bucket: 'job-attachments', orgId });
}
