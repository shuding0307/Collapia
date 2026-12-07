'use server';

import { getTranslations } from 'next-intl/server';

import {
  ADMIN_MOCK_TODAY,
  allowedReportActions,
  getReportedSampleUrl,
  listAdminReports,
  REPORT_MESSAGE_MAX,
  SAMPLE_REASON_MAX,
  type ReportAction,
  type ReportStatus,
  type SuspensionDuration,
} from '@/entities/admin';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

export interface ReportDecision {
  action: ReportAction;
  message: string;
  /** 이용 정지일 때만 */
  duration?: SuspensionDuration;
}

export interface ReportDecisionResult {
  status: Exclude<ReportStatus, 'open'>;
  outcome: ReportAction;
  resolution: string;
  resolvedOn: string;
}

// 신고 처리 (API 3-9 resolveReport). 관리자만. 기각 · 경고 · 공고 숨김 · 후기 숨김 · 이용 정지, 메모는 신고자에게 결과로 보인다.
// 목업이라 저장·알림은 하지 않고, 화면이 들고 있는 현재 상태(from)로 검사한다. 모든 처리는 감사 로그에 남는다.
// TODO(6단계): resolve_report RPC (상태 전이 + 제재 적용 + 신고자·대상 알림 + audit_logs).
export async function handleReport(
  reportId: string,
  from: ReportStatus,
  decision: ReportDecision,
): Promise<ActionResult<ReportDecisionResult>> {
  const [tErrors, t, viewer, reports] = await Promise.all([
    getTranslations('errors'),
    getTranslations('adminReports.review.errors'),
    getViewer(),
    listAdminReports(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'admin') return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  const report = reports.find((item) => item.id === reportId);
  if (!report) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  if (from !== 'open') return fail('INVALID_TRANSITION', t('closed'));
  if (!allowedReportActions(report).includes(decision.action)) {
    return fail('INVALID_TRANSITION', t('notAllowed'));
  }

  const message = decision.message.trim();
  if (message === '') {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      message: t('messageRequired'),
    });
  }
  if (message.length > REPORT_MESSAGE_MAX) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      message: t('messageTooLong', { max: REPORT_MESSAGE_MAX }),
    });
  }
  return ok({
    status: decision.action === 'dismiss' ? 'dismissed' : 'resolved',
    outcome: decision.action,
    resolution: message,
    resolvedOn: ADMIN_MOCK_TODAY,
  });
}

// 신고된 지원의 비공개 샘플 보기 (API 3-9 viewReportedSample). 평소에는 관리자도 볼 수 없고, 신고·분쟁이 접수된 지원에 한해
// 사유를 적어야 열린다. 열 때마다 누가·언제·어떤 지원을·왜 열었는지 감사 로그에 남는다. 팀 메모는 열지 않는다.
// TODO(6단계): view_reported_sample RPC (사유 기록 + audit_logs, MFA 확인).
export async function viewReportedSample(
  reportId: string,
  reason: string,
): Promise<ActionResult<{ url: string }>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('adminReports.sample.errors'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'admin') return fail('FORBIDDEN', tErrors('FORBIDDEN'));

  const text = reason.trim();
  if (text === '') {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { reason: t('reasonRequired') });
  }
  if (text.length > SAMPLE_REASON_MAX) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      reason: t('reasonTooLong', { max: SAMPLE_REASON_MAX }),
    });
  }
  const url = await getReportedSampleUrl(reportId);
  if (!url) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  return ok({ url });
}
