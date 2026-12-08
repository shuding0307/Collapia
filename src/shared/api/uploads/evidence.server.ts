import 'server-only';

import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';

import { cleanUploadedDocument } from './document.server';
import {
  EVIDENCE_EXTENSIONS,
  EVIDENCE_MAX_BYTES,
  isEvidenceMimeType,
  isEvidencePath,
} from './evidence';
import type { UploadResult } from './image.server';

const BUCKET = 'verification';
// 관리자가 볼 때 만드는 서명 URL 의 유효 시간 (SECURITY 4장: 증빙 5분)
const VIEW_URL_SECONDS = 300;

// 1단계: 그 브랜드 폴더에 한 번만 쓸 수 있는 업로드 토큰. Storage 정책이 그 브랜드 멤버에게만 발급한다.
export async function signEvidenceUpload(input: {
  orgId: string;
  contentType: string;
  size: number;
}): Promise<UploadResult<{ path: string; token: string }>> {
  if (!isEvidenceMimeType(input.contentType)) return { ok: false, reason: 'INVALID_TYPE' };
  if (!Number.isFinite(input.size) || input.size <= 0 || input.size > EVIDENCE_MAX_BYTES) {
    return { ok: false, reason: 'TOO_LARGE' };
  }
  const path = `${input.orgId}/${crypto.randomUUID()}.${EVIDENCE_EXTENSIONS[input.contentType]}`;
  if (!isEvidencePath(path, input.orgId)) return { ok: false, reason: 'FORBIDDEN' };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, reason: 'FORBIDDEN' };
  return { ok: true, data: { path: data.path, token: data.token } };
}

// 3단계: 검증·정리 (document.server). 그 전에 로그인한 사람이 그 브랜드 멤버인지 확인한다 (org_members 는 멤버만 읽힌다).
export async function completeEvidenceUpload(
  userId: string,
  path: string,
): Promise<UploadResult<{ path: string }>> {
  const orgId = path.split('/')[0] ?? '';
  if (!isEvidencePath(path, orgId)) return { ok: false, reason: 'FORBIDDEN' };
  const supabase = await createSupabaseServerClient();
  const { data: member } = await supabase
    .from('org_members')
    .select('org_id')
    .eq('org_id', orgId)
    .eq('profile_id', userId)
    .eq('status', 'active')
    .maybeSingle();
  if (!member) return { ok: false, reason: 'FORBIDDEN' };
  return cleanUploadedDocument(BUCKET, path, EVIDENCE_MAX_BYTES);
}

// 관리자가 볼 때: 증빙 서명 URL (5분). 관리자 화면에서만 부른다 (부르는 쪽이 관리자인지 먼저 확인한다).
export async function signEvidenceUrls(paths: string[]): Promise<(string | null)[]> {
  if (paths.length === 0) return [];
  const { data } = await createSupabaseAdminClient()
    .storage.from(BUCKET)
    .createSignedUrls(paths, VIEW_URL_SECONDS);
  return paths.map((path) => data?.find((item) => item.path === path)?.signedUrl ?? null);
}
