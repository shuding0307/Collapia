import type { Database } from '@/shared/types/database';

import type { JobModerationNotice, JobSummary } from './types';

type JobStatus = Database['public']['Enums']['job_status'];

export interface JobListResult {
  items: JobSummary[];
  total: number;
  page: number;
  totalPages: number;
}

// 내/브랜드 공고 목록(회사·매니저용)의 한 줄. 게시 중과 임시저장, 마감이 있다 (spec/profiles.md 04).
export interface StudioJobRow {
  id: string;
  title: string;
  orgId: string;
  orgName: string;
  managerName: string | null;
  status: Extract<JobStatus, 'open' | 'draft'> | 'closed';
  headcount: number;
  selectedCount: number;
  applicantCount: number;
  /** 마감일 (ISO). 상시모집·임시저장은 null */
  deadline: string | null;
  /** 운영팀이 숨기거나 수정을 요청했으면 그 사유 */
  moderation?: JobModerationNotice | null;
}
