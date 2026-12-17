'use server';

import { getTranslations } from 'next-intl/server';

import {
  ADMIN_MOCK_TODAY,
  allowedReportActions,
  getReportedSampleUrl,
  REPORT_MESSAGE_MAX,
  SAMPLE_REASON_MAX,
  type ReportAction,
  type ReportStatus,
  type SuspensionDuration,
} from '@/entities/admin';
import { getAdminReport } from '@/entities/admin/server';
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

// 화면의 처리 → resolve_report 의 action
const ACTIONS: Record<ReportAction, string> = {
  dismiss: 'dismiss',
  warn: 'warn',
  suspend: 'suspend',
  hideJob: 'hide_job',
  hideReview: 'hide_review',
};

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

// 신고 처리 (API 3-8 adminResolveReport). 관리자만. 기각 · 경고 · 공고 숨김 · 후기 숨김 · 이용 정지, 메모는 신고자에게 결과로 보인다.
// 실제 신고는 resolve_report RPC (DB 상태로 전이 검사, 제재 적용, 신고자·대상 알림, audit_logs).
// 목업 신고는 저장하지 않아서 화면이 보고 있는 현재 상태(from)로 검사한다.
export async function handleReport(
  reportId: string,
  initialFrom: ReportStatus,
  decision: ReportDecision,
): Promise<ActionResult<ReportDecisionResult>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('adminReports.review.errors'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'admin') return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  const report = await getAdminReport(reportId);
  if (!report) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  // 실제 신고는 DB 의 현재 상태로 검사한다
  const from = isUuid(reportId) ? report.status : initialFrom;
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
  const status = decision.action === 'dismiss' ? 'dismissed' : 'resolved';
  if (!isUuid(reportId)) {
    return ok({
      status,
      outcome: decision.action,
      resolution: message,
      resolvedOn: ADMIN_MOCK_TODAY,
    });
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('resolve_report', {
    p_report_id: reportId,
    p_action: ACTIONS[decision.action],
    p_note: message,
    // 기간 없음은 null
    p_suspend_days:
      decision.action === 'suspend' && decision.duration && decision.duration !== 'indefinite'
        ? Number(decision.duration)
        : undefined,
  });
  if (error) {
    const code = errorCodeOf(error.message);
    if (code !== 'INVALID_TRANSITION') return fail(code, tErrors(code));
    // 대상에 맞지 않는 처리(detail 'action')와 이미 처리된 신고를 나눠 알린다
    return fail(code, error.details === 'action' ? t('notAllowed') : t('closed'));
  }
  return ok({ status, outcome: decision.action, resolution: message, resolvedOn: seoulToday() });
}

// 신고된 지원의 비공개 샘플 보기 (API 3-9 viewReportedSample). 평소에는 관리자도 볼 수 없고, 신고·분쟁이 접수된 지원에 한해
// 사유를 적어야 열린다. 열 때마다 누가·언제·어떤 지원을·왜 열었는지 감사 로그에 남는다. 팀 메모는 열지 않는다.
// 실제 신고는 view_reported_sample RPC (분쟁이 접수된 지원의 샘플만, 사유 기록 + 시간당 20회 + audit_logs)로 열고, 목업 신고는 목업 링크를 돌려준다.
// MFA 확인은 MFA 등록 화면과 함께 건다.
export async function viewReportedSample(
  reportId: string,
  reason: string,
): Promise<ActionResult<{ urls: string[] }>> {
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
  if (isUuid(reportId)) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc('view_reported_sample', {
      p_report_id: reportId,
      p_reason: text,
    });
    if (error) {
      const code = errorCodeOf(error.message);
      return fail(code, tErrors(code));
    }
    return ok({ urls: (data ?? []).map((row) => row.url) });
  }
  const url = await getReportedSampleUrl(reportId);
  if (!url) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  return ok({ urls: [url] });
}
