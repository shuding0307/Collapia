import 'server-only';

import { isUuid } from '@/shared/lib';

import type { MyApplicationCard, MyApplicationForJob } from '../model/types';

import { readMyApplicationForJob, readMyApplications } from './readApplications';

// 내가 이 공고에 한 지원. 쿠키를 읽으므로 <Suspense> 안에서 부른다.
export async function getMyApplicationForJob(
  viewerId: string,
  jobId: string,
): Promise<MyApplicationForJob | null> {
  return isUuid(viewerId) && isUuid(jobId) ? readMyApplicationForJob(viewerId, jobId) : null;
}

export async function listMyApplications(viewerId: string): Promise<MyApplicationCard[]> {
  return readMyApplications(viewerId);
}
