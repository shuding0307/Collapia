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
import { fail, ok, type ActionResult } from '@/shared/lib';

export type FeedbackUpdate =
  | { kind: 'status'; status: FeedbackStatus }
  | { kind: 'note'; note: string }
  | { kind: 'reply'; message: string };

export type FeedbackUpdateResult =
  | { kind: 'status'; status: FeedbackStatus }
  | { kind: 'note'; note: string }
  | { kind: 'reply'; reply: FeedbackReply };

// 의견 처리 (API 3-9 updateFeedback). 관리자만. 상태 바꾸기 · 내부 메모(팀끼리만) · 답변 쓰기(보낸 사람에게 서비스 안 알림, 메일 없음).
// 목업이라 저장·알림은 하지 않는다.
// TODO(6단계): feedback 상태·메모 갱신과 reply_to_feedback RPC (알림 생성 + audit_logs).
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

  if (update.kind === 'status') {
    if (!FEEDBACK_STATUSES.includes(update.status)) {
      return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'));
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
  return ok({
    kind: 'reply',
    reply: { id: `rep-${feedbackId}-${message.length}`, at: ADMIN_MOCK_TODAY, text: message },
  });
}
