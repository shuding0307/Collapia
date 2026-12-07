import 'server-only';

import { isUuid } from '@/shared/lib';

import type { Applicant } from '../model/types';

import { listApplicants as listMockApplicants } from './mockApplicants';
import { readApplicants } from './readApplicants';

// 목업 공고(job-001 …)는 목업 지원자, 실제 공고(uuid)는 DB. 쿠키를 읽으므로 <Suspense> 안에서 부른다.
export async function listApplicants(jobId: string, viewerId: string): Promise<Applicant[]> {
  return isUuid(jobId) ? readApplicants(jobId, viewerId) : listMockApplicants(jobId);
}
