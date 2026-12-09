import { ADMIN_MOCK_TODAY, daysBetween } from './verification';

// A5 신고 처리 (spec/admin.md A5, policy/reports-and-sanctions)
// 신고 사유 6개는 정책, "스팸 메시지"는 PNG 에 있는 예시, 뒤 3개는 분쟁 접수 사유.
export const REPORT_REASONS = [
  'fraud',
  'externalContact',
  'externalPayment',
  'inappropriate',
  'impersonation',
  'other',
  'spam',
  'unpaid',
  'termsMismatch',
  'contentMisuse',
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_TARGET_TYPES = [
  'user',
  'job',
  'message',
  'conversation',
  'brand',
  'review',
  'application',
  'collaboration',
] as const;
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

export const REPORT_STATUSES = ['open', 'resolved', 'dismissed'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export function parseReportTab(value: string | null | undefined): ReportStatus {
  return REPORT_STATUSES.find((tab) => tab === value) ?? 'open';
}

export const REPORT_ACTIONS = ['dismiss', 'warn', 'hideJob', 'hideReview', 'suspend'] as const;
export type ReportAction = (typeof REPORT_ACTIONS)[number];

export type ReportEvidence =
  | { kind: 'messages'; items: Array<{ from: 'reporter' | 'target'; text: string }> }
  | { kind: 'review'; rating: number; text: string }
  | { kind: 'text'; text: string };

export interface AdminReport {
  id: string;
  /** 신고(report) 인지 협업 계약 분쟁(dispute) 인지 */
  kind: 'report' | 'dispute';
  targetType: ReportTargetType;
  reason: ReportReason;
  reporter: { name: string; role: 'creator' | 'company' | 'manager' };
  target: {
    name: string;
    role: 'creator' | 'company' | 'manager' | 'brand' | null;
    warningCount: number | null;
    href: string | null;
    /** 경고·정지를 받을 계정이 있는지 (브랜드 대상은 그 일을 한 계정) */
    hasAccount: boolean;
  };
  relatedJob: string | null;
  reportedOn: string;
  /** 신고자가 적은 내용 */
  details: string;
  evidence: ReportEvidence;
  /** 신고된 지원의 비공개 샘플이 있어 "샘플 보기"를 쓸 수 있는지 */
  hasSample: boolean;
  status: ReportStatus;
  outcome: ReportAction | null;
  /** 처리 때 신고자에게 결과로 보인 메모 */
  resolution: string | null;
  resolvedOn: string | null;
}

// 신고 대상에 따라 쓸 수 있는 처리 (기각은 항상). DB 의 resolve_report 도 같은 기준으로 막는다
export function allowedReportActions(report: AdminReport): ReportAction[] {
  const actions: ReportAction[] = ['dismiss'];
  if (report.targetType === 'review') actions.push('hideReview');
  if (report.relatedJob) actions.push('hideJob');
  if (report.target.hasAccount) actions.push('warn', 'suspend');
  return actions;
}

// 협업 분쟁은 접수 14일 안에 결과를 알린다 (초안, policy/reports-and-sanctions)
export const DISPUTE_RESULT_DAYS = 14;

export function disputeDueOn(reportedOn: string) {
  return new Date(Date.parse(reportedOn) + DISPUTE_RESULT_DAYS * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

/** today: 실제 신고는 오늘(서울), 목업은 ADMIN_MOCK_TODAY */
export function disputeDaysLeft(reportedOn: string, today: string = ADMIN_MOCK_TODAY) {
  return daysBetween(today, disputeDueOn(reportedOn));
}

export const REPORT_MESSAGE_MAX = 500;
export const SAMPLE_REASON_MAX = 200;
