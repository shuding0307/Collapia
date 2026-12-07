import 'server-only';

import { isUuid } from '@/shared/lib';

import type { MyApplicationCard } from '../model/types';

import { getMockApplicationForJob, type MyApplicationForJob } from './getMyApplicationForJob.query';
import { listMockApplications } from './listMyApplications.query';
import { readMyApplicationForJob, readMyApplications } from './readApplications';

// 미리보기 역할(가짜 id)은 목업, 실제 로그인 계정은 DB. 쿠키를 읽으므로 <Suspense> 안에서 부른다.
export async function getMyApplicationForJob(
  viewerId: string,
  jobId: string,
): Promise<MyApplicationForJob | null> {
  return isUuid(viewerId) && isUuid(jobId)
    ? readMyApplicationForJob(viewerId, jobId)
    : getMockApplicationForJob(jobId);
}

export async function listMyApplications(viewerId: string): Promise<MyApplicationCard[]> {
  return isUuid(viewerId) ? readMyApplications(viewerId) : listMockApplications();
}
