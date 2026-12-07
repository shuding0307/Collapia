'use client';

import { createSupabaseBrowserClient } from '@/shared/api/supabase/browser';

import { AVATAR_MAX_BYTES, isAvatarMimeType } from './avatar';

export type AvatarUploadError = 'INVALID_TYPE' | 'TOO_LARGE' | 'INVALID_IMAGE' | 'FAILED';

type Step =
  | { ok: true; data: { path?: string; token?: string; preview?: boolean } }
  | { ok: false; reason: string };

async function post(url: string, body: unknown): Promise<Step> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return (await response.json()) as Step;
  } catch {
    return { ok: false, reason: 'FAILED' };
  }
}

function toError(reason: string): AvatarUploadError {
  return reason === 'INVALID_TYPE' || reason === 'TOO_LARGE' || reason === 'INVALID_IMAGE'
    ? reason
    : 'FAILED';
}

// 사진 올리기 한 번: 형식·크기 1차 확인 → 서버에 업로드 토큰 요청 → Storage 에 직접 업로드 → 서버가 검증·정리 → 새 경로.
// 미리보기 역할(가짜 계정)은 서버가 preview 로 답해서 올리지 않고 { preview: true } 만 돌려준다.
export async function uploadAvatar(
  file: File,
): Promise<{ path: string } | { preview: true } | { error: AvatarUploadError }> {
  if (!isAvatarMimeType(file.type)) return { error: 'INVALID_TYPE' };
  if (file.size > AVATAR_MAX_BYTES) return { error: 'TOO_LARGE' };

  const signed = await post('/api/uploads/sign', {
    kind: 'avatar',
    contentType: file.type,
    size: file.size,
  });
  if (!signed.ok) return { error: toError(signed.reason) };
  if (signed.data.preview) return { preview: true };
  const { path, token } = signed.data;
  if (!path || !token) return { error: 'FAILED' };

  const { error } = await createSupabaseBrowserClient()
    .storage.from('avatars')
    .uploadToSignedUrl(path, token, file, { contentType: file.type });
  if (error) return { error: 'FAILED' };

  const completed = await post('/api/uploads/complete', { kind: 'avatar', path });
  if (!completed.ok) return { error: toError(completed.reason) };
  return completed.data.path ? { path: completed.data.path } : { error: 'FAILED' };
}
