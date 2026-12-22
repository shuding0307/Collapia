import 'server-only';

import { isUuid } from '@/shared/lib';

import type { Applicant } from '../model/types';

import { readApplicants } from './readApplicants';

// DB 의 지원자. 쿠키를 읽으므로 <Suspense> 안에서 부른다.
export async function listApplicants(jobId: string, viewerId: string): Promise<Applicant[]> {
  return isUuid(jobId) ? readApplicants(jobId, viewerId) : [];
}
