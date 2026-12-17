import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';

import {
  CHAT_FILE_EXTENSIONS,
  CHAT_FILE_MAX_BYTES,
  isChatFileMimeType,
  isChatFilePath,
} from './chatAttachment';
import { cleanUploadedDocument } from './document.server';
import type { UploadResult } from './image.server';

const BUCKET = 'chat-attachments';
// 볼 때 만드는 서명 URL 의 유효 시간 (SECURITY 4장: 채팅 첨부 10분)
const VIEW_URL_SECONDS = 600;

// 1단계: 그 대화방 폴더에 한 번만 쓸 수 있는 업로드 토큰을 준다. Storage 정책이 그 방 참여자에게만 발급한다.
// TODO(10단계): 레이트리밋 (사용자당 분당 횟수).
export async function signChatAttachmentUpload(input: {
  conversationId: string;
  contentType: string;
  size: number;
}): Promise<UploadResult<{ path: string; token: string }>> {
  if (!isChatFileMimeType(input.contentType)) return { ok: false, reason: 'INVALID_TYPE' };
  if (!Number.isFinite(input.size) || input.size <= 0 || input.size > CHAT_FILE_MAX_BYTES) {
    return { ok: false, reason: 'TOO_LARGE' };
  }
  const path = `${input.conversationId}/${crypto.randomUUID()}.${CHAT_FILE_EXTENSIONS[input.contentType]}`;
  if (!isChatFilePath(path, input.conversationId)) return { ok: false, reason: 'FORBIDDEN' };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, reason: 'FORBIDDEN' };
  return { ok: true, data: { path: data.path, token: data.token } };
}

// 3단계: 올라간 파일을 검증하고 정리한다 (document.server). 그 전에 로그인한 사람이 그 방 참여자인지 확인한다.
export async function completeChatAttachmentUpload(
  path: string,
): Promise<UploadResult<{ path: string }>> {
  const conversationId = path.split('/')[0] ?? '';
  if (!isChatFilePath(path, conversationId)) return { ok: false, reason: 'FORBIDDEN' };
  const supabase = await createSupabaseServerClient();
  const { data: conversation } = await supabase
    .from('conversations')
    .select('id')
    .eq('id', conversationId)
    .maybeSingle();
  if (!conversation) return { ok: false, reason: 'FORBIDDEN' };

  return cleanUploadedDocument(BUCKET, path, CHAT_FILE_MAX_BYTES);
}

// 볼 때: 첨부의 서명 URL (10분). Storage 정책이 그 방 참여자에게만 만들어 준다. 실패한 파일은 빈 값.
export async function signChatAttachmentUrls(paths: string[]): Promise<(string | null)[]> {
  if (paths.length === 0) return [];
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.storage.from(BUCKET).createSignedUrls(paths, VIEW_URL_SECONDS);
  return paths.map((path) => data?.find((item) => item.path === path)?.signedUrl ?? null);
}
