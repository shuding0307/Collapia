'use server';

import { getTranslations } from 'next-intl/server';

import { getCollaborationById } from '@/entities/collaboration';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

import { FIRST_MESSAGE_MAX } from '../model/limits';

// 선정한 크리에이터에게 채팅 걸기 (API 3-7 startChatWithSelected). 크리에이터의 수락 없이 회사가 첫 메시지를 보내면 방이 열린다 (policy/chat 선정 뒤 채팅).
// 미인증 브랜드도 할 수 있다. 목업이라 방은 만들지 않는다.
// TODO(6단계): start_chat_with_selected RPC (선정된 지원 확인·차단 검사, 방이 이미 있으면 그 방 사용, 크리에이터 알림).
export async function startChatWithCreator(
  collaborationId: string,
  message: string,
): Promise<ActionResult<{ opened: true }>> {
  const [tErrors, t, viewer, collaboration] = await Promise.all([
    getTranslations('errors'),
    getTranslations('collabs.chat.errors'),
    getViewer(),
    getCollaborationById(collaborationId),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'company' && viewer.role !== 'manager') {
    return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  }
  if (!collaboration) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  if (!viewer.orgs.some((org) => org.slug === collaboration.org.slug)) {
    return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  }
  if (collaboration.conversationId) return fail('CONFLICT', tErrors('CONFLICT'));

  const text = message.trim();
  if (text === '') {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { message: t('required') });
  }
  if (text.length > FIRST_MESSAGE_MAX) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      message: t('tooLong', { max: FIRST_MESSAGE_MAX }),
    });
  }
  return ok({ opened: true });
}
