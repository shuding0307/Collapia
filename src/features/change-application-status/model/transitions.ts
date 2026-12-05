import type { ApplicationStatus } from '@/entities/chat';

// 지원 상태는 앞으로만 간다: 지원 완료 → 검토 중 → 선정 / 불합격 (policy/jobs-and-applications 지원 상태).
// 불합격을 24시간 안에 되돌리는 건 지원자 관리(13)에서 다룬다.
export const STATUS_TRANSITIONS: Partial<Record<ApplicationStatus, ApplicationStatus[]>> = {
  applied: ['reviewing', 'selected', 'rejected'],
  reviewing: ['selected', 'rejected'],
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
