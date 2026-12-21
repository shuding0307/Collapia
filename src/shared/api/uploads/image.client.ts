'use client';

import { createSupabaseBrowserClient } from '@/shared/api/supabase/browser';

export type ImageUploadError = 'INVALID_TYPE' | 'TOO_LARGE' | 'INVALID_IMAGE' | 'FAILED';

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

// 업로드 한도(시간당 20건)를 넘으면 서버가 RATE_LIMITED 로 답한다. 보통 사용으로는 닿지 않아서 따로 문구를 두지 않고 "잠시 뒤 다시" 실패 안내로 보여준다.
function toError(reason: string): ImageUploadError {
  return reason === 'INVALID_TYPE' || reason === 'TOO_LARGE' || reason === 'INVALID_IMAGE'
    ? reason
    : 'FAILED';
}

// 파일 올리기 한 번: 서버에 업로드 토큰 요청 → Storage 에 직접 업로드 → 서버가 검증·정리 → 새 경로.
// 형식·크기 1차 확인은 부르는 쪽이 한다. 미리보기 역할(가짜 계정)은 서버가 preview 로 답해서 올리지 않고 { preview: true } 만 돌려준다.
export async function uploadImage(
  file: File,
  target: {
    kind: 'avatar' | 'orgLogo' | 'warmup' | 'chat' | 'jobAttachment' | 'feedback' | 'evidence';
    bucket: string;
    collaborationId?: string;
    conversationId?: string;
    orgId?: string;
  },
): Promise<{ path: string } | { preview: true } | { error: ImageUploadError }> {
  const signed = await post('/api/uploads/sign', {
    kind: target.kind,
    collaborationId: target.collaborationId,
    conversationId: target.conversationId,
    orgId: target.orgId,
    contentType: file.type,
    size: file.size,
  });
  if (!signed.ok) return { error: toError(signed.reason) };
  if (signed.data.preview) return { preview: true };
  const { path, token } = signed.data;
  if (!path || !token) return { error: 'FAILED' };

  const { error } = await createSupabaseBrowserClient()
    .storage.from(target.bucket)
    .uploadToSignedUrl(path, token, file, { contentType: file.type });
  if (error) return { error: 'FAILED' };

  const completed = await post('/api/uploads/complete', { kind: target.kind, path });
  if (!completed.ok) return { error: toError(completed.reason) };
  return completed.data.path ? { path: completed.data.path } : { error: 'FAILED' };
}
