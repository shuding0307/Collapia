'use server';

import { getTranslations } from 'next-intl/server';

import { toSeoulMinute } from '@/entities/applicant/server';
import { chatViewerFrom, type ApplicationStatus } from '@/entities/chat';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

import {
  REJECTION_NOTE_MAX,
  REJECTION_REASONS,
  STATUS_TRANSITIONS,
  type RejectionReason,
} from '../model/transitions';

// 지원 상태 바꾸기 (API 3-6 changeApplicationStatus). 그 브랜드의 회사·매니저만, 지원 완료 → 검토 중 → 선정 / 불합격 순서로만 (불합격은 24시간 안에 검토 중으로 되돌릴 수 있다).
// 채팅(11)과 지원자 관리(13)가 같이 쓴다.
// 실제 지원(uuid)은 change_application_status RPC: 그 공고 브랜드 멤버 확인, 전이·불합격 24시간 검사, 상태 이력, 샘플 삭제 예정일,
// 선정 때 신원정보 확인과 협업 생성(조건 확인 단계 + 조건서, ADR-0021)·인원 마감 안내, 크리에이터 알림, 방이 있으면 시스템 메시지.
// 목업 지원(a-101 …)은 저장하지 않는다. 화면이 넘긴 신원정보 등록 여부는 입력 창을 먼저 띄우기 위한 것이고, 실제 검사는 RPC 가 한다.
export interface StatusChange {
  status: ApplicationStatus;
  /** 바뀐 시각 (서울, "YYYY-MM-DDTHH:mm") */
  changedAt: string;
  /** 선정으로 모집 인원이 다 찼는지 */
  headcountReached: boolean;
  /** 불합격으로 바꿨을 때 남긴 사유 */
  rejection: { code: string | null; note: string | null } | null;
}

export async function changeApplicationStatus(
  applicationId: string,
  from: ApplicationStatus,
  to: ApplicationStatus,
  reason: { code: string; note: string } | null,
  brandIdentityRegistered: boolean,
): Promise<ActionResult<StatusChange>> {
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

  const changedAt = toSeoulMinute(new Date().toISOString());
  const rejection =
    to === 'rejected' ? { code: reason?.code || null, note: reason?.note.trim() || null } : null;
  if (!isUuid(applicationId)) {
    return ok({ status: to, changedAt, headcountReached: false, rejection });
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc('change_application_status', {
    p_application_id: applicationId,
    p_to: to,
    p_rejection_reason_code: (rejection?.code as RejectionReason | null) ?? undefined,
    p_rejection_reason: rejection?.note ?? undefined,
  });
  if (error) {
    const code: ErrorCode = (ERROR_CODES as readonly string[]).includes(error.message)
      ? (error.message as ErrorCode)
      : 'INTERNAL';
    if (code === 'VALIDATION_FAILED' && error.details === 'identity') {
      return fail(code, tErrors(code), { identity: t('identityRequired') });
    }
    return fail(code, tErrors(code));
  }
  const result = data as { headcountReached?: boolean } | null;
  return ok({
    status: to,
    changedAt,
    headcountReached: result?.headcountReached === true,
    rejection,
  });
}
