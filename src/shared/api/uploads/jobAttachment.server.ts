import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';

import { cleanUploadedDocument } from './document.server';
import type { UploadResult } from './image.server';
import {
  isJobAttachmentMimeType,
  isJobAttachmentPath,
  JOB_ATTACHMENT_EXTENSIONS,
  JOB_ATTACHMENT_MAX_BYTES,
} from './jobAttachment';

const BUCKET = 'job-attachments';
// 볼 때 만드는 서명 URL 의 유효 시간 (채팅 첨부와 같은 10분)
const VIEW_URL_SECONDS = 600;

// 1단계: 그 브랜드 폴더에 한 번만 쓸 수 있는 업로드 토큰. Storage 정책이 그 브랜드 멤버에게만 발급한다.
export async function signJobAttachmentUpload(input: {
  orgId: string;
  contentType: string;
  size: number;
}): Promise<UploadResult<{ path: string; token: string }>> {
  if (!isJobAttachmentMimeType(input.contentType)) return { ok: false, reason: 'INVALID_TYPE' };
  if (!Number.isFinite(input.size) || input.size <= 0 || input.size > JOB_ATTACHMENT_MAX_BYTES) {
    return { ok: false, reason: 'TOO_LARGE' };
  }
  const path = `${input.orgId}/${crypto.randomUUID()}.${JOB_ATTACHMENT_EXTENSIONS[input.contentType]}`;
  if (!isJobAttachmentPath(path, input.orgId)) return { ok: false, reason: 'FORBIDDEN' };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, reason: 'FORBIDDEN' };
  return { ok: true, data: { path: data.path, token: data.token } };
}

// 3단계: 검증·정리 (document.server). 그 전에 로그인한 사람이 그 브랜드 멤버인지 확인한다 (org_members 는 멤버만 읽힌다).
export async function completeJobAttachmentUpload(
  userId: string,
  path: string,
): Promise<UploadResult<{ path: string }>> {
  const orgId = path.split('/')[0] ?? '';
  if (!isJobAttachmentPath(path, orgId)) return { ok: false, reason: 'FORBIDDEN' };
  const supabase = await createSupabaseServerClient();
  const { data: member } = await supabase
    .from('org_members')
    .select('org_id')
    .eq('org_id', orgId)
    .eq('profile_id', userId)
    .eq('status', 'active')
    .maybeSingle();
  if (!member) return { ok: false, reason: 'FORBIDDEN' };
  return cleanUploadedDocument(BUCKET, path, JOB_ATTACHMENT_MAX_BYTES);
}

// 볼 때: 첨부의 서명 URL (10분). Storage 정책이 그 브랜드 멤버와 공개된 공고를 보는 로그인한 사람에게만 만들어 준다. 실패한 파일은 빈 값.
// 열기는 그대로, 내려받기는 파일 이름을 붙인 별도 주소 (Storage 가 첨부 파일로 내려준다).
export async function signJobAttachmentUrls(
  items: { path: string; name: string }[],
): Promise<{ open: string | null; download: string | null }[]> {
  if (items.length === 0) return [];
  const supabase = await createSupabaseServerClient();
  const bucket = supabase.storage.from(BUCKET);
  return Promise.all(
    items.map(async ({ path, name }) => {
      const [open, download] = await Promise.all([
        bucket.createSignedUrl(path, VIEW_URL_SECONDS),
        bucket.createSignedUrl(path, VIEW_URL_SECONDS, { download: name }),
      ]);
      return { open: open.data?.signedUrl ?? null, download: download.data?.signedUrl ?? null };
    }),
  );
}
