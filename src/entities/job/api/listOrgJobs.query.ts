import { getMockJobs } from './mockJobs';
import type { JobSummary } from '../model/types';

// 목업: 이 브랜드의 진행 중(open) 공고, 최신순. 5단계에서 listOrgJobs(Supabase) 로 바꾼다.
export async function listMockOrgJobs(orgId: string): Promise<JobSummary[]> {
  return getMockJobs()
    .filter((job) => job.org.id === orgId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
