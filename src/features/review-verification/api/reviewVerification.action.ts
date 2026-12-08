'use server';

import { getTranslations } from 'next-intl/server';

import {
  ADMIN_MOCK_TODAY,
  checklistFor,
  VERIFICATION_MESSAGE_MAX,
  type ChecklistItem,
  type VerificationStatus,
} from '@/entities/admin';
import { getVerificationRequest } from '@/entities/admin/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

function errorCodeOf(message: string): ErrorCode {
  return (ERROR_CODES as readonly string[]).includes(message) ? (message as ErrorCode) : 'INTERNAL';
}

function seoulToday() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

// 화면의 처리 → review_verification 의 decision
const DECISIONS = {
  approve: 'approve',
  reject: 'reject',
  requestInfo: 'request_info',
  confirmAuto: 'confirm_auto',
  revokeAuto: 'revoke',
} as const;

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

// 인증 신청 처리 (API 3-9 reviewVerification). 관리자만.
// 실제 신청은 review_verification RPC (DB 상태로 전이 검사, 브랜드 배지·상태 반영, 신청자 알림, audit_logs). 승인 체크리스트는 여기서 확인한다.
// 목업 신청은 저장하지 않아서 화면이 보고 있는 현재 상태(from)를 받아 전이를 검사한다.
export async function reviewVerification(
  requestId: string,
  initialFrom: VerificationStatus,
  input: ReviewInput,
): Promise<ActionResult<ReviewResult>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('adminVerify.review.errors'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'admin') return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  const request = await getVerificationRequest(requestId);
  if (!request) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  // 실제 신청은 DB 의 현재 상태로 검사한다
  const from = isUuid(requestId) ? request.status : initialFrom;

  const isOpen = from === 'pending' || from === 'info_requested';
  const isAuto = from === 'auto_approved';
  const allowed = input.kind === 'confirmAuto' || input.kind === 'revokeAuto' ? isAuto : isOpen;
  if (!allowed) return fail('INVALID_TRANSITION', t('closed'));

  if (input.kind === 'approve') {
    const missing = checklistFor(request).some((item) => !input.checked.includes(item));
    if (missing) {
      return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { checklist: t('checklist') });
    }
    return decide(requestId, input.kind, null, 'approved');
  }
  if (input.kind === 'confirmAuto') return decide(requestId, input.kind, null, 'approved');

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
  return decide(requestId, input.kind, message, status);
}

// 실제 신청이면 RPC 로 처리하고, 목업이면 저장하지 않고 결과만 돌려준다
async function decide(
  requestId: string,
  kind: ReviewInput['kind'],
  message: string | null,
  status: VerificationStatus,
): Promise<ActionResult<ReviewResult>> {
  if (!isUuid(requestId)) return ok({ status, decidedOn: ADMIN_MOCK_TODAY, message });
  const [tErrors, t] = await Promise.all([
    getTranslations('errors'),
    getTranslations('adminVerify.review.errors'),
  ]);
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('review_verification', {
    p_request_id: requestId,
    p_decision: DECISIONS[kind],
    p_note: message ?? undefined,
  });
  if (error) {
    const code = errorCodeOf(error.message);
    return fail(code, code === 'INVALID_TRANSITION' ? t('closed') : tErrors(code));
  }
  return ok({ status, decidedOn: seoulToday(), message });
}
