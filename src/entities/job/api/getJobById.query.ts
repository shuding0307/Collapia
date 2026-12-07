import type { JobDetail } from '../model/types';

import { getMockJobs } from './mockJobs';
import { toMockJobDetail } from './mockJobDetails';

export function listMockJobIds() {
  return getMockJobs().map((job) => job.id);
}

// 목업: 가짜 데이터에서 찾는다. 5단계에서 Supabase 쿼리로 바꾼다 (open 은 공개, draft·closed 는 멤버만).
export async function getMockJobById(id: string): Promise<JobDetail | null> {
  const job = getMockJobs().find((item) => item.id === id);
  return job ? toMockJobDetail(job) : null;
}
