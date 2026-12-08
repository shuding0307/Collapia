'use server';

import { getTranslations } from 'next-intl/server';

import { chatViewerFrom, type ChatSide } from '@/entities/chat';
import { getConversation } from '@/entities/chat/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

function errorCodeOf(message: string): ErrorCode {
  return (ERROR_CODES as readonly string[]).includes(message) ? (message as ErrorCode) : 'INTERNAL';
}

// 대화 차단·해제 (API 3-7 blockConversation · unblockConversation). 방 단위이고, 차단한 쪽만 풀 수 있다.
// 브랜드 쪽은 그 브랜드의 회사·매니저 누구나 할 수 있고 누가 했는지 기록된다.
// 실제 방은 block_conversation / unblock_conversation RPC (차단한 사람·시각 기록). 목업 방은 저장하지 않는다.
async function authorize(conversationId: string) {
  const [t, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return { error: fail('UNAUTHENTICATED', t('UNAUTHENTICATED')) };
  const context = chatViewerFrom(viewer);
  if (!context) return { error: fail('FORBIDDEN', t('FORBIDDEN')) };
  const conversation = await getConversation(conversationId, context);
  if (!conversation) return { error: fail('NOT_FOUND', t('NOT_FOUND')) };
  return { error: null, side: context.side, conversation, t };
}

// 실제 방이면 RPC 를 부르고 실패하면 오류 코드를 화면 문구로 바꾼다
async function callRpc(
  conversationId: string,
  name: 'block_conversation' | 'unblock_conversation',
  t: Awaited<ReturnType<typeof getTranslations<'errors'>>>,
) {
  if (!isUuid(conversationId)) return null;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc(name, { p_conversation_id: conversationId });
  if (!error) return null;
  const code = errorCodeOf(error.message);
  return fail(code, t(code));
}

export async function blockConversation(
  conversationId: string,
): Promise<ActionResult<{ blockedBy: ChatSide }>> {
  const auth = await authorize(conversationId);
  if (auth.error) return auth.error;
  if (auth.conversation.blockedBy) return fail('CONFLICT', auth.t('CONFLICT'));
  const failed = await callRpc(conversationId, 'block_conversation', auth.t);
  return failed ?? ok({ blockedBy: auth.side });
}

export async function unblockConversation(conversationId: string): Promise<ActionResult<null>> {
  const auth = await authorize(conversationId);
  if (auth.error) return auth.error;
  const t = await getTranslations('errors');
  // 차단한 쪽만 풀 수 있다.
  if (auth.conversation.blockedBy !== null && auth.conversation.blockedBy !== auth.side) {
    return fail('FORBIDDEN', t('FORBIDDEN'));
  }
  const failed = await callRpc(conversationId, 'unblock_conversation', t);
  return failed ?? ok(null);
}
