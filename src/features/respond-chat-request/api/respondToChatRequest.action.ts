'use server';

import { getTranslations } from 'next-intl/server';

import { chatViewerFrom } from '@/entities/chat';
import { getConversation } from '@/entities/chat/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { fail, isUuid, ok, type ActionResult } from '@/shared/lib';

// 채팅 요청 수락·거절 (API 3-7 respondToChatRequest). 크리에이터만, 받은 요청에만 할 수 있다.
// 실제 방은 respond_to_chat_request RPC (수락하면 방이 열리고 요청한 회사에 알림). 목업 방은 저장하지 않는다.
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
  if (isUuid(conversationId)) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc('respond_to_chat_request', {
      p_conversation_id: conversationId,
      p_accept: accept,
    });
    // 그 사이 만료됐거나 이미 응답한 요청
    if (error) return fail('INVALID_TRANSITION', t('INVALID_TRANSITION'));
  }
  return ok({ status: accept ? 'open' : 'declined' });
}
