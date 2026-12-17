'use client';

import { AVATAR_MAX_BYTES, isAvatarMimeType } from './avatar';
import { uploadImage, type ImageUploadError } from './image.client';

export type AvatarUploadError = ImageUploadError;

// 프로필 사진 올리기: 형식·크기 1차 확인 → 업로드 (image.client)
export async function uploadAvatar(
  file: File,
): Promise<{ path: string } | { preview: true } | { error: AvatarUploadError }> {
  if (!isAvatarMimeType(file.type)) return { error: 'INVALID_TYPE' };
  if (file.size > AVATAR_MAX_BYTES) return { error: 'TOO_LARGE' };
  return uploadImage(file, { kind: 'avatar', bucket: 'avatars' });
}
