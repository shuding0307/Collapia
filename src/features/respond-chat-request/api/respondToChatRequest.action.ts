'use server';

import { getTranslations } from 'next-intl/server';

import { chatViewerFrom, getConversation } from '@/entities/chat';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

// 채팅 요청 수락·거절 (API 3-7 respondToChatRequest). 크리에이터만, 받은 요청에만 할 수 있다. 목업이라 저장은 하지 않는다.
// TODO(6단계): respond_to_chat_request RPC (14일 만료·차단 검사, 수락하면 방 열림 + 브랜드에 알림 메일).
export async function respondToChatRequest(
  conversationId: string,
  accept: boolean,
): Promise<ActionResult<{ status: 'open' | 'declined' }>> {
  const [t, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return fail('UNAUTHENTICATED', t('UNAUTHENTICATED'));
  const context = chatViewerFrom(viewer);
  if (context?.side !== 'creator') return fail('FORBIDDEN', t('FORBIDDEN'));

  const conversation = await getConversation(conversationId, context);
  if (!conversation) return fail('NOT_FOUND', t('NOT_FOUND'));
  if (conversation.status !== 'requested' || conversation.request?.from !== 'brand') {
    return fail('INVALID_TRANSITION', t('INVALID_TRANSITION'));
  }
  return ok({ status: accept ? 'open' : 'declined' });
}
