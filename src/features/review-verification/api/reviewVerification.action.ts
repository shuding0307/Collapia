'use server';

import { getTranslations } from 'next-intl/server';

import {
  ADMIN_MOCK_TODAY,
  checklistFor,
  listVerificationRequests,
  VERIFICATION_MESSAGE_MAX,
  type ChecklistItem,
  type VerificationStatus,
} from '@/entities/admin';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

export type ReviewInput =
  | { kind: 'approve'; checked: ChecklistItem[] }
  | { kind: 'reject'; message: string }
  | { kind: 'requestInfo'; message: string }
  | { kind: 'confirmAuto' }
  | { kind: 'revokeAuto'; message: string };

export interface ReviewResult {
  status: VerificationStatus;
  decidedOn: string;
  message: string | null;
}

// 인증 신청 처리 (API 3-9 reviewVerification). 관리자만. 목업이라 저장·알림은 하지 않고, 상태는 화면이 들고 있다.
// 목업 서버는 상태를 저장하지 않아서 화면이 보고 있는 현재 상태(from)를 받아 전이를 검사한다.
// TODO(6단계): review_verification RPC (상태 전이 + 신청자 알림 + audit_logs, 배지 취소는 사유 필수).
export async function reviewVerification(
  requestId: string,
  from: VerificationStatus,
  input: ReviewInput,
): Promise<ActionResult<ReviewResult>> {
  const [tErrors, t, viewer, requests] = await Promise.all([
    getTranslations('errors'),
    getTranslations('adminVerify.review.errors'),
    getViewer(),
    listVerificationRequests(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'admin') return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  const request = requests.find((item) => item.id === requestId);
  if (!request) return fail('NOT_FOUND', tErrors('NOT_FOUND'));

  const isOpen = from === 'pending' || from === 'info_requested';
  const isAuto = from === 'auto_approved';
  const allowed = input.kind === 'confirmAuto' || input.kind === 'revokeAuto' ? isAuto : isOpen;
  if (!allowed) return fail('INVALID_TRANSITION', t('closed'));

  if (input.kind === 'approve') {
    const missing = checklistFor(request).some((item) => !input.checked.includes(item));
    if (missing) {
      return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { checklist: t('checklist') });
    }
    return ok({ status: 'approved', decidedOn: ADMIN_MOCK_TODAY, message: null });
  }
  if (input.kind === 'confirmAuto') {
    return ok({ status: 'approved', decidedOn: ADMIN_MOCK_TODAY, message: null });
  }

  const message = input.message.trim();
  if (message === '') {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      message: t('messageRequired'),
    });
  }
  if (message.length > VERIFICATION_MESSAGE_MAX) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      message: t('messageTooLong', { max: VERIFICATION_MESSAGE_MAX }),
    });
  }
  const status: VerificationStatus =
    input.kind === 'reject'
      ? 'rejected'
      : input.kind === 'requestInfo'
        ? 'info_requested'
        : 'revoked';
  return ok({ status, decidedOn: ADMIN_MOCK_TODAY, message });
}
