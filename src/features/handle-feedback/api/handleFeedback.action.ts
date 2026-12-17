'use server';

import { getTranslations } from 'next-intl/server';

import {
  ADMIN_MOCK_TODAY,
  FEEDBACK_NOTE_MAX,
  FEEDBACK_REPLY_MAX,
  FEEDBACK_STATUSES,
  type FeedbackReply,
  type FeedbackStatus,
} from '@/entities/admin';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

function errorCodeOf(message: string): ErrorCode {
  return (ERROR_CODES as readonly string[]).includes(message) ? (message as ErrorCode) : 'INTERNAL';
}

function seoulDay(iso: string) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

export type FeedbackUpdate =
  | { kind: 'status'; status: FeedbackStatus }
  | { kind: 'note'; note: string }
  | { kind: 'reply'; message: string };

export type FeedbackUpdateResult =
  | { kind: 'status'; status: FeedbackStatus }
  | { kind: 'note'; note: string }
  | { kind: 'reply'; reply: FeedbackReply };

// 의견 처리 (API 3-9 updateFeedback). 관리자만. 상태 바꾸기 · 내부 메모(팀끼리만) · 답변 쓰기(보낸 사람에게 서비스 안 알림, 메일 없음).
// 실제 의견은 update_feedback / reply_to_feedback RPC (관리자 확인, 답변 알림, audit_logs). 답변은 의견 하나에 하나라 다시 쓰면 바뀐다.
// 목업 의견(미리보기 역할)은 저장하지 않는다.
export async function updateFeedback(
  feedbackId: string,
  update: FeedbackUpdate,
): Promise<ActionResult<FeedbackUpdateResult>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('adminFeedback.errors'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'admin') return fail('FORBIDDEN', tErrors('FORBIDDEN'));

  const isReal = isUuid(feedbackId);
  const supabase = isReal ? await createSupabaseServerClient() : null;

  if (update.kind === 'status') {
    if (!FEEDBACK_STATUSES.includes(update.status)) {
      return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'));
    }
    if (supabase) {
      const { error } = await supabase.rpc('update_feedback', {
        p_feedback_id: feedbackId,
        p_status: update.status,
      });
      if (error) return fail(errorCodeOf(error.message), tErrors(errorCodeOf(error.message)));
    }
    return ok({ kind: 'status', status: update.status });
  }
  if (update.kind === 'note') {
    const note = update.note.trim();
    if (note.length > FEEDBACK_NOTE_MAX) {
      return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
        note: t('noteTooLong', { max: FEEDBACK_NOTE_MAX }),
      });
    }
    if (supabase) {
      const { error } = await supabase.rpc('update_feedback', {
        p_feedback_id: feedbackId,
        p_internal_note: note,
      });
      if (error) return fail(errorCodeOf(error.message), tErrors(errorCodeOf(error.message)));
    }
    return ok({ kind: 'note', note });
  }

  const message = update.message.trim();
  if (message === '') {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { reply: t('replyRequired') });
  }
  if (message.length > FEEDBACK_REPLY_MAX) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      reply: t('replyTooLong', { max: FEEDBACK_REPLY_MAX }),
    });
  }
  if (supabase) {
    const { data, error } = await supabase.rpc('reply_to_feedback', {
      p_feedback_id: feedbackId,
      p_reply: message,
    });
    if (error) return fail(errorCodeOf(error.message), tErrors(errorCodeOf(error.message)));
    return ok({
      kind: 'reply',
      reply: { id: `${feedbackId}-reply`, at: seoulDay(data), text: message },
    });
  }
  return ok({
    kind: 'reply',
    reply: { id: `rep-${feedbackId}-${message.length}`, at: ADMIN_MOCK_TODAY, text: message },
  });
}
