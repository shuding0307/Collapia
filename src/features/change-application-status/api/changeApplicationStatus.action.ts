'use server';

import { getTranslations } from 'next-intl/server';

import { chatViewerFrom, type ApplicationStatus } from '@/entities/chat';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

import { REJECTION_NOTE_MAX, REJECTION_REASONS, STATUS_TRANSITIONS } from '../model/transitions';

// 지원 상태 바꾸기 (API 3-6 changeApplicationStatus). 그 브랜드의 회사·매니저만, 지원 완료 → 검토 중 → 선정 / 불합격 순서로만 (불합격은 24시간 안에 검토 중으로 되돌릴 수 있다).
// 채팅(11)과 지원자 관리(13)가 같이 쓴다.
// 목업이라 저장·알림은 하지 않는다.
// 선정하면 협업이 "조건 확인"으로 만들어지고 크리에이터에게 조건서가 간다 (동의 7일).
// TODO(6단계): change_application_status RPC (그 공고 브랜드 멤버 확인, 선정 때 브랜드 신원정보 확인과 협업·조건서 생성, 불합격 되돌리기 24시간 검사, 선정 인원 마감 안내, 크리에이터 알림, 방이 있으면 시스템 메시지).
export async function changeApplicationStatus(
  applicationId: string,
  from: ApplicationStatus,
  to: ApplicationStatus,
  reason: { code: string; note: string } | null,
  brandIdentityRegistered: boolean,
): Promise<ActionResult<{ status: ApplicationStatus }>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('chat.status.errors'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  const context = chatViewerFrom(viewer);
  if (context?.side !== 'brand') return fail('FORBIDDEN', tErrors('FORBIDDEN'));

  if (applicationId === '') return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  if (!(STATUS_TRANSITIONS[from] ?? []).includes(to)) {
    return fail('INVALID_TRANSITION', tErrors('INVALID_TRANSITION'));
  }
  // 선정하려면 브랜드 신원정보가 등록돼 있어야 한다 (크리에이터가 동의하기 전에 보는 정보, policy/collaboration-agreement 흐름 1).
  if (to === 'selected' && !brandIdentityRegistered) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      identity: t('identityRequired'),
    });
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
