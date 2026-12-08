'use client';

import { FEEDBACK_SHOT_MAX_BYTES, isFeedbackShotMimeType } from './feedbackShot';
import { uploadImage, type ImageUploadError } from './image.client';

// 의견 스크린샷 올리기: 형식·크기 1차 확인 → 내 폴더에 업로드 (image.client)
export async function uploadFeedbackShot(
  file: File,
): Promise<{ path: string } | { preview: true } | { error: ImageUploadError }> {
  if (!isFeedbackShotMimeType(file.type)) return { error: 'INVALID_TYPE' };
  if (file.size > FEEDBACK_SHOT_MAX_BYTES) return { error: 'TOO_LARGE' };
  return uploadImage(file, { kind: 'feedback', bucket: 'feedback-attachments' });
}
