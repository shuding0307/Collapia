'use server';

import { getTranslations } from 'next-intl/server';

import { chatViewerFrom, getConversation, type ApplicationStatus } from '@/entities/chat';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

import { REJECTION_NOTE_MAX, REJECTION_REASONS, STATUS_TRANSITIONS } from '../model/transitions';

// 지원 상태 바꾸기 (API 3-6 changeApplicationStatus). 그 브랜드의 회사·매니저만, 지원 완료 → 검토 중 → 선정 / 불합격 순서로만.
// 목업이라 저장·알림은 하지 않는다.
// TODO(6단계): change_application_status RPC (불합격 되돌리기 24시간, 선정 인원 마감 안내, 크리에이터 알림, 방이 있으면 시스템 메시지).
export async function changeApplicationStatus(
  conversationId: string,
  applicationId: string,
  from: ApplicationStatus,
  to: ApplicationStatus,
  reason: { code: string; note: string } | null,
): Promise<ActionResult<{ status: ApplicationStatus }>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('chat.status.errors'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  const context = chatViewerFrom(viewer);
  if (context?.side !== 'brand') return fail('FORBIDDEN', tErrors('FORBIDDEN'));

  const conversation = await getConversation(conversationId, context);
  const thread = conversation?.jobs.find(
    (job) => job.id === applicationId && job.kind === 'application',
  );
  if (!conversation || !thread) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  if (!(STATUS_TRANSITIONS[from] ?? []).includes(to)) {
    return fail('INVALID_TRANSITION', tErrors('INVALID_TRANSITION'));
  }
  if (to === 'rejected' && reason) {
    if (!(REJECTION_REASONS as readonly string[]).includes(reason.code)) {
      return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
        reason: t('unknownReason'),
      });
    }
    if (reason.note.trim().length > REJECTION_NOTE_MAX) {
      return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
        note: t('noteTooLong', { max: REJECTION_NOTE_MAX }),
      });
    }
  }
  return ok({ status: to });
}
