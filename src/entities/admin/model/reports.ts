import { ADMIN_MOCK_TODAY, daysBetween } from './verification';

// A5 신고 처리 (spec/admin.md A5, policy/reports-and-sanctions, policy/ad-disclosure)
// 신고 사유 8개는 정책, "스팸 메시지"는 PNG 에 있는 예시, 뒤 3개는 분쟁 접수 사유.
export const REPORT_REASONS = [
  'fraud',
  'externalContact',
  'externalPayment',
  'inappropriate',
  'impersonation',
  'adMissing',
  'adRemoval',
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

// 신고 대상에 따라 쓸 수 있는 처리 (기각은 항상)
export function allowedReportActions(report: AdminReport): ReportAction[] {
  const actions: ReportAction[] = ['dismiss'];
  if (report.targetType === 'review') actions.push('hideReview');
  if (report.relatedJob || report.targetType === 'job') actions.push('hideJob');
  actions.push('warn', 'suspend');
  return actions;
}

// 협업 분쟁은 접수 14일 안에 결과를 알린다 (초안, policy/reports-and-sanctions)
export const DISPUTE_RESULT_DAYS = 14;

export function disputeDueOn(reportedOn: string) {
  return new Date(Date.parse(reportedOn) + DISPUTE_RESULT_DAYS * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

export function disputeDaysLeft(reportedOn: string) {
  return daysBetween(ADMIN_MOCK_TODAY, disputeDueOn(reportedOn));
}

export const REPORT_MESSAGE_MAX = 500;
export const SAMPLE_REASON_MAX = 200;
