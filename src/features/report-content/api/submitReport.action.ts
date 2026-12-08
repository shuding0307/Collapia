'use server';

import { getTranslations } from 'next-intl/server';

import { ADMIN_MOCK_TODAY } from '@/entities/admin';
import { getCreatorIdByHandle } from '@/entities/creator/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

import {
  isDispute,
  REPORT_DETAILS_MAX,
  REPORT_TARGET_TYPES,
  reasonsFor,
  type ReportReason,
  type ReportTarget,
  type ReportTargetType,
} from '../model/types';

type DbTarget = 'user' | 'job' | 'conversation' | 'organization' | 'review' | 'collaboration';
type DbReason =
  | 'scam'
  | 'external_contact'
  | 'external_payment'
  | 'inappropriate'
  | 'impersonation'
  | 'other'
  | 'unpaid'
  | 'terms_mismatch'
  | 'content_misuse';

// 화면의 신고 대상 → DB report_target (채팅 신고는 대화방 단위)
const DB_TARGETS: Record<ReportTargetType, DbTarget> = {
  user: 'user',
  job: 'job',
  message: 'conversation',
  brand: 'organization',
  review: 'review',
  collaboration: 'collaboration',
};

const DB_REASONS: Record<ReportReason, DbReason> = {
  fraud: 'scam',
  externalContact: 'external_contact',
  externalPayment: 'external_payment',
  inappropriate: 'inappropriate',
  impersonation: 'impersonation',
  other: 'other',
  unpaid: 'unpaid',
  termsMismatch: 'terms_mismatch',
  contentMisuse: 'content_misuse',
};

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

// 신고 대상의 DB id. 크리에이터는 프로필 주소로 찾는다. 목업 대상(가짜 id)이면 null.
async function dbTargetId(target: ReportTarget) {
  if (target.type === 'user')
    return isUuid(target.id) ? target.id : getCreatorIdByHandle(target.id);
  return isUuid(target.id) ? target.id : null;
}

export interface SubmitReportInput {
  target: ReportTarget;
  reason: ReportReason | '';
  details: string;
}

export interface SubmitReportResult {
  receivedOn: string;
  /** 분쟁이면 결과를 알려 주는 기한 ("YYYY-MM-DD") */
  resultDueOn: string | null;
}

function addDays(date: string, days: number) {
  return new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);
}

// 신고·분쟁 접수 (API 3-8 submitReport). 로그인한 사용자만, 하루 10건까지. 상대에게는 알리지 않고, 접수하면 관리자 신고 처리(A5)에 들어간다.
// 분쟁은 접수 확인 3영업일 안, 결과는 접수 14일 안 (초안).
// 실제 대상은 submit_report RPC (대상이 있고 볼 수 있는지, 분쟁은 그 협업 당사자인지, 하루 10건 한도). 목업 대상은 저장하지 않는다.
// 접수 확인 알림은 운영팀이 확인한 뒤 보낸다 (자동 알림 없음).
export async function submitReport(
  input: SubmitReportInput,
): Promise<ActionResult<SubmitReportResult>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('reportDialog.errors'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (!REPORT_TARGET_TYPES.includes(input.target.type) || input.target.id === '') {
    return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  }

  const fieldErrors: Record<string, string> = {};
  if (input.reason === '' || !reasonsFor(input.target).includes(input.reason)) {
    fieldErrors.reason = t('reasonRequired');
  }
  const details = input.details.trim();
  if ((isDispute(input.target) || input.reason === 'other') && details === '') {
    fieldErrors.details = t('detailsRequired');
  } else if (details.length > REPORT_DETAILS_MAX) {
    fieldErrors.details = t('detailsTooLong', { max: REPORT_DETAILS_MAX });
  }
  if (Object.keys(fieldErrors).length > 0) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), fieldErrors);
  }
  const reason = input.reason as ReportReason;

  const targetId = isUuid(viewer.id) ? await dbTargetId(input.target) : null;
  if (!targetId) {
    return ok({
      receivedOn: ADMIN_MOCK_TODAY,
      resultDueOn: isDispute(input.target) ? addDays(ADMIN_MOCK_TODAY, 14) : null,
    });
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('submit_report', {
    p_target_type: DB_TARGETS[input.target.type],
    p_target_id: targetId,
    p_reason: DB_REASONS[reason],
    p_detail: details || undefined,
  });
  if (error) {
    const code = errorCodeOf(error.message);
    if (code === 'VALIDATION_FAILED') {
      return fail(code, tErrors(code), {
        [error.details === 'reason' ? 'reason' : 'details']:
          error.details === 'reason' ? t('reasonRequired') : t('detailsRequired'),
      });
    }
    return fail(code, tErrors(code));
  }
  const today = seoulToday();
  return ok({
    receivedOn: today,
    resultDueOn: isDispute(input.target) ? addDays(today, 14) : null,
  });
}
