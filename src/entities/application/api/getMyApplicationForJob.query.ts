import type { ApplicationStatus } from '../model/types';

// 목업: 미리보기 크리에이터(김하늘)의 지원 상태. 6단계에서 getMyApplicationForJob(Supabase) 로 바꾼다.
const MOCK_MY_APPLICATIONS: Record<string, ApplicationStatus> = {
  'job-002': 'reviewing',
  'job-003': 'withdrawn',
  'job-004': 'rejected',
  'job-005': 'applied',
  'job-006': 'selected',
};

export interface MyApplicationForJob {
  status: ApplicationStatus;
}

export async function getMyApplicationForJob(jobId: string): Promise<MyApplicationForJob | null> {
  const status = MOCK_MY_APPLICATIONS[jobId];
  return status ? { status } : null;
}
