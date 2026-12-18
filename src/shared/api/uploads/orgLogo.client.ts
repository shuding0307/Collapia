'use client';

import { AVATAR_MAX_BYTES, isAvatarMimeType } from './avatar';
import { uploadImage, type ImageUploadError } from './image.client';

// 브랜드 로고 올리기: 형식·크기 1차 확인 → 업로드 (image.client). 올릴 수 있는 사람은 그 브랜드의 owner · admin.
export async function uploadOrgLogo(
  file: File,
  orgId: string,
): Promise<{ path: string } | { preview: true } | { error: ImageUploadError }> {
  if (!isAvatarMimeType(file.type)) return { error: 'INVALID_TYPE' };
  if (file.size > AVATAR_MAX_BYTES) return { error: 'TOO_LARGE' };
  return uploadImage(file, { kind: 'orgLogo', bucket: 'avatars', orgId });
}
