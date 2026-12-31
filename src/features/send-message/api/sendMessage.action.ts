'use server';

import { getTranslations } from 'next-intl/server';
import { after } from 'next/server';

import {
  CHAT_ATTACHMENT_MAX_BYTES,
  CHAT_ATTACHMENT_MAX_COUNT,
  CHAT_ATTACHMENT_TYPES,
  chatViewerFrom,
  MESSAGE_MAX,
  toSeoulMinute,
  type ChatAttachment,
  type UserMessage,
} from '@/entities/chat';
import { getMessage } from '@/entities/chat/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

import { pushNewMessage } from './pushNewMessage';

function errorCodeOf(message: string): ErrorCode {
  return (ERROR_CODES as readonly string[]).includes(message) ? (message as ErrorCode) : 'INTERNAL';
}

// 메시지 보내기 (API 3-7 sendMessage). 실제 방은 send_message RPC (참여자·active 방만, 차단된 방 불가, 분당 30건).
// 첨부는 화면이 먼저 chat-attachments 에 올리고(/api/uploads, 검증·이미지 재인코딩) 경로와 원래 이름을 넘긴다.
// TODO: 번역용 원문 언어 감지, 웹 푸시 알림.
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

  // RPC 가 참여자·차단·요청 상태를 DB 값으로 검사한다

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

  if (attachments.some((file) => !file.path)) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      attachments: t('fileUploadFailed'),
    });
  }
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc('send_message', {
    p_conversation_id: conversationId,
    p_body: text,
    p_attachments: attachments.map((file) => ({
      path: file.path,
      name: file.name.slice(0, 200),
      type: file.type,
      size: file.size,
    })),
  });
  if (error) {
    const code = errorCodeOf(error.message);
    if (code !== 'FORBIDDEN') return fail(code, tErrors(code));
    // 차단됐거나 아직 수락 전인 방: 어느 쪽인지 알려 준다
    const { data: room } = await supabase
      .from('conversations')
      .select('blocked_by')
      .eq('id', conversationId)
      .maybeSingle();
    return fail(code, room?.blocked_by ? t('blocked') : t('notAccepted'));
  }
  // 상대에게 새 메시지 푸시 (응답을 보낸 뒤에 한다. 받는 사람이 방을 열어 두었거나 1시간 안에 이미 보냈으면 DB 가 걸러 준다)
  after(() => pushNewMessage({ conversationId, senderId: viewer.id, senderName: viewer.name }));
  // 저장된 메시지를 다시 읽어 첨부 서명 URL 까지 붙여 돌려준다
  const saved = await getMessage(conversationId, data, context);
  if (saved?.kind === 'user') return ok(saved);

  return ok({
    kind: 'user',
    id: data,
    at: toSeoulMinute(),
    side: context.side,
    senderName: viewer.name,
    body: text,
    lang: '',
    attachments,
  });
}
