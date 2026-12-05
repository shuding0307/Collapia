'use server';

import { getTranslations } from 'next-intl/server';

import { chatViewerFrom, getConversation, type ChatSide } from '@/entities/chat';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

// 대화 차단·해제 (API 3-7 blockConversation · unblockConversation). 방 단위이고, 차단한 쪽만 풀 수 있다.
// 브랜드 쪽은 그 브랜드의 회사·매니저 누구나 할 수 있고 누가 했는지 기록된다. 목업이라 저장은 하지 않는다.
// TODO(6단계): block_conversation / unblock_conversation RPC, 차단 기록(감사 로그).
async function authorize(conversationId: string) {
  const [t, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return { error: fail('UNAUTHENTICATED', t('UNAUTHENTICATED')) };
  const context = chatViewerFrom(viewer);
  if (!context) return { error: fail('FORBIDDEN', t('FORBIDDEN')) };
  const conversation = await getConversation(conversationId, context);
  if (!conversation) return { error: fail('NOT_FOUND', t('NOT_FOUND')) };
  return { error: null, side: context.side, conversation };
}

export async function blockConversation(
  conversationId: string,
): Promise<ActionResult<{ blockedBy: ChatSide }>> {
  const auth = await authorize(conversationId);
  if (auth.error) return auth.error;
  return ok({ blockedBy: auth.side });
}

export async function unblockConversation(conversationId: string): Promise<ActionResult<null>> {
  const auth = await authorize(conversationId);
  if (auth.error) return auth.error;
  const t = await getTranslations('errors');
  // 차단한 쪽만 풀 수 있다.
  if (auth.conversation.blockedBy !== null && auth.conversation.blockedBy !== auth.side) {
    return fail('FORBIDDEN', t('FORBIDDEN'));
  }
  return ok(null);
}
