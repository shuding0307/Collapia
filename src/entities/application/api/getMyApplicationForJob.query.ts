import { MOCK_MY_APPLICATIONS } from './mockMyApplications';
import type { ApplicationStatus } from '../model/types';

export interface MyApplicationForJob {
  status: ApplicationStatus;
}

// 목업: 내 지원 목록에서 이 공고의 지원 상태를 찾는다. 6단계에서 getMyApplicationForJob(Supabase) 로 바꾼다.
export async function getMockApplicationForJob(jobId: string): Promise<MyApplicationForJob | null> {
  const found = MOCK_MY_APPLICATIONS.find(
    (card) => card.kind === 'application' && card.jobId === jobId,
  );
  return found?.kind === 'application' ? { status: found.status } : null;
}
