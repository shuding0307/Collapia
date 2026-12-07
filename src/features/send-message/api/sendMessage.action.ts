'use server';

import { getTranslations } from 'next-intl/server';

import {
  CHAT_ATTACHMENT_MAX_BYTES,
  CHAT_ATTACHMENT_MAX_COUNT,
  CHAT_ATTACHMENT_TYPES,
  CHAT_MOCK_NOW,
  chatViewerFrom,
  getConversation,
  MESSAGE_MAX,
  type ChatAttachment,
  type UserMessage,
} from '@/entities/chat';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

// 메시지 보내기 (API 3-7 sendMessage). 목업이라 저장·푸시는 하지 않는다.
// TODO(6단계): send_message RPC (분당 30건, 차단·요청 상태 검사, 번역용 원문 언어 감지, 웹 푸시 알림).
export async function sendMessage(
  conversationId: string,
  body: string,
  attachments: ChatAttachment[],
): Promise<ActionResult<UserMessage>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('chat.errors'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  const context = chatViewerFrom(viewer);
  if (!context) return fail('FORBIDDEN', tErrors('FORBIDDEN'));

  const conversation = await getConversation(conversationId, context);
  if (!conversation) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  if (conversation.blockedBy) return fail('FORBIDDEN', t('blocked'));
  // 채팅 요청은 수락되기 전까지 첫 메시지 1개만 오간다.
  if (conversation.status === 'requested') return fail('FORBIDDEN', t('notAccepted'));

  const text = body.trim();
  if (text === '' && attachments.length === 0) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { body: t('empty') });
  }
  if (text.length > MESSAGE_MAX) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      body: t('tooLong', { max: MESSAGE_MAX }),
    });
  }
  if (attachments.length > CHAT_ATTACHMENT_MAX_COUNT) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      attachments: t('tooManyFiles', { max: CHAT_ATTACHMENT_MAX_COUNT }),
    });
  }
  for (const file of attachments) {
    if (!(CHAT_ATTACHMENT_TYPES as readonly string[]).includes(file.type)) {
      return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
        attachments: t('fileType'),
      });
    }
    if (file.size > CHAT_ATTACHMENT_MAX_BYTES) {
      return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
        attachments: t('fileTooLarge', { mb: CHAT_ATTACHMENT_MAX_BYTES / 1024 / 1024 }),
      });
    }
  }

  return ok({
    kind: 'user',
    id: `m-${crypto.randomUUID()}`,
    at: CHAT_MOCK_NOW,
    side: context.side,
    senderName: viewer.name,
    body: text,
    lang: 'ko',
    attachments,
  });
}
