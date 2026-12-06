export const REPORT_TARGET_TYPES = [
  'user',
  'job',
  'message',
  'brand',
  'review',
  'collaboration',
] as const;
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

export interface ReportTarget {
  type: ReportTargetType;
  /** 대상의 id (채팅은 대화 id, 크리에이터는 프로필 주소) */
  id: string;
}

// 협업 상세의 "문제 신고"는 분쟁 접수, 나머지는 신고다 (policy/reports-and-sanctions).
export function isDispute(target: ReportTarget) {
  return target.type === 'collaboration';
}

export const REPORT_REASONS_FOR_REPORT = [
  'fraud',
  'externalContact',
  'externalPayment',
  'inappropriate',
  'impersonation',
  'adMissing',
  'adRemoval',
  'other',
] as const;

export const REPORT_REASONS_FOR_DISPUTE = [
  'unpaid',
  'termsMismatch',
  'contentMisuse',
  'other',
] as const;

export type ReportReason =
  (typeof REPORT_REASONS_FOR_REPORT)[number] | (typeof REPORT_REASONS_FOR_DISPUTE)[number];

export function reasonsFor(target: ReportTarget): readonly ReportReason[] {
  return isDispute(target) ? REPORT_REASONS_FOR_DISPUTE : REPORT_REASONS_FOR_REPORT;
}

export const REPORT_DETAILS_MAX = 1000;
