'use server';

import { getTranslations } from 'next-intl/server';

import { ADMIN_MOCK_TODAY } from '@/entities/admin';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

import {
  isDispute,
  REPORT_DETAILS_MAX,
  REPORT_TARGET_TYPES,
  reasonsFor,
  type ReportReason,
  type ReportTarget,
} from '../model/types';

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
// 분쟁은 접수 확인 3영업일 안, 결과는 접수 14일 안 (초안). 목업이라 저장·알림·한도 계산은 하지 않는다.
// TODO(6단계): reports 행 추가 + 하루 10건 한도(RATE_LIMITED) + 접수 알림, 분쟁은 협업 당사자인지 확인.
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
  return ok({
    receivedOn: ADMIN_MOCK_TODAY,
    resultDueOn: isDispute(input.target) ? addDays(ADMIN_MOCK_TODAY, 14) : null,
  });
}
