import type { ApplicationStatus } from '@/entities/chat';

// 지원 상태는 앞으로만 간다: 지원 완료 → 검토 중 → 선정 / 불합격 (policy/jobs-and-applications 지원 상태).
// 불합격은 24시간 안에만 검토 중으로 되돌릴 수 있다 (시간 검사는 서버가 한다).
export const STATUS_TRANSITIONS: Partial<Record<ApplicationStatus, ApplicationStatus[]>> = {
  applied: ['reviewing', 'selected', 'rejected'],
  reviewing: ['selected', 'rejected'],
  rejected: ['reviewing'],
};

export const REJECTION_REASONS = [
  'not_matching',
  'sample_mismatch',
  'headcount_filled',
  'other',
] as const;
export type RejectionReason = (typeof REJECTION_REASONS)[number];
export const REJECTION_NOTE_MAX = 300;

export function canChangeStatus(status: ApplicationStatus) {
  return (STATUS_TRANSITIONS[status] ?? []).length > 0;
}
