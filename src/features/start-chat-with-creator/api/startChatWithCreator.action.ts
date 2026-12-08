'use server';

import { getTranslations } from 'next-intl/server';

import { getBrandCollaboration } from '@/entities/collaboration/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

import { FIRST_MESSAGE_MAX } from '../model/limits';

function errorCodeOf(message: string): ErrorCode {
  return (ERROR_CODES as readonly string[]).includes(message) ? (message as ErrorCode) : 'INTERNAL';
}

// 선정한 크리에이터에게 채팅 걸기 (API 3-7 startChatWithSelected). 크리에이터의 수락 없이 회사가 첫 메시지를 보내면 방이 열린다 (policy/chat 선정 뒤 채팅).
// 미인증 브랜드도 할 수 있다. 실제 협업은 start_chat_with_selected RPC (권한·차단 검사, 대기 중인 방도 열기, 크리에이터 알림).
// 목업 협업은 방을 만들지 않는다.
export async function startChatWithCreator(
  collaborationId: string,
  message: string,
): Promise<ActionResult<{ conversationId: string | null }>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('collabs.chat.errors'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'company' && viewer.role !== 'manager') {
    return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  }
  const isReal = isUuid(collaborationId);
  if (!isReal) {
    const collaboration = await getBrandCollaboration(collaborationId, {
      id: viewer.id,
      orgSlugs: viewer.orgs.map((org) => org.slug),
    });
    if (!collaboration) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
    if (collaboration.conversationId) return fail('CONFLICT', tErrors('CONFLICT'));
  }

  const text = message.trim();
  if (text === '') {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { message: t('required') });
  }
  if (text.length > FIRST_MESSAGE_MAX) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      message: t('tooLong', { max: FIRST_MESSAGE_MAX }),
    });
  }
  if (!isReal) return ok({ conversationId: null });

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc('start_chat_with_selected', {
    p_collaboration_id: collaborationId,
    p_message: text,
  });
  if (error) {
    const code = errorCodeOf(error.message);
    return fail(code, tErrors(code));
  }
  return ok({ conversationId: data });
}
