'use client';

import { CHAT_FILE_MAX_BYTES, isChatFileMimeType } from './chatAttachment';
import { uploadImage, type ImageUploadError } from './image.client';

// 채팅 첨부 올리기: 형식·크기 1차 확인 → 그 대화방 폴더에 업로드 (image.client). 이미지·PDF.
export async function uploadChatAttachment(
  file: File,
  conversationId: string,
): Promise<{ path: string } | { preview: true } | { error: ImageUploadError }> {
  if (!isChatFileMimeType(file.type)) return { error: 'INVALID_TYPE' };
  if (file.size > CHAT_FILE_MAX_BYTES) return { error: 'TOO_LARGE' };
  return uploadImage(file, { kind: 'chat', bucket: 'chat-attachments', conversationId });
}
