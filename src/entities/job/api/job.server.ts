import 'server-only';

import { isUuid } from '@/shared/lib';

import type { JobFilters } from '../model/filters';
import type { JobDetail, JobSummary } from '../model/types';

import { getMockJobById } from './getJobById.query';
import { filterJobs, type JobListResult } from './getJobs.query';
import { listMockOrgJobs } from './listOrgJobs.query';
import { listMockStudioJobs, type StudioJobRow } from './listStudioJobs.query';
import { getMockJobs } from './mockJobs';
import { readJobById, readJobMeta, readOpenJobs, readStudioJobs } from './readJobs';
import { readIsJobSaved } from './savedJobs';
import { readWarmupTemplate } from './warmupTemplate';

// 목업 공고면 가짜 데이터, 아니면 DB(jobs)에서 읽는다 (open 은 공개, draft·closed 는 멤버만 — RLS).
// 쿠키를 읽으므로 <Suspense> 안에서 부른다.
export async function getJobById(id: string): Promise<JobDetail | null> {
  return (await getMockJobById(id)) ?? (isUuid(id) ? readJobById(id) : null);
}

// 공고 찾기 목록: 목업 공고와 DB 의 게시 중 공고를 합쳐 거르고 정렬한다.
export async function searchJobs(filters: JobFilters): Promise<JobListResult> {
  const real = await readOpenJobs();
  return filterJobs([...getMockJobs(), ...real], filters);
}

// 한 브랜드의 게시 중 공고 (최신순)
export async function listOrgJobs(orgId: string): Promise<JobSummary[]> {
  if (!isUuid(orgId)) return listMockOrgJobs(orgId);
  return readOpenJobs({ orgId });
}

// 내 브랜드들의 공고 (게시 중, 임시저장, 마감 순)
export async function listStudioJobs(orgIds: string[]): Promise<StudioJobRow[]> {
  const mock = await listMockStudioJobs(orgIds.filter((id) => !isUuid(id)));
  const real = await readStudioJobs(orgIds.filter(isUuid));
  const rows = [...real, ...mock];
  return (['open', 'draft', 'closed'] as const).flatMap((status) =>
    rows.filter((row) => row.status === status),
  );
}

// 검색엔진용 메타데이터. 쿠키를 읽지 않는다.
export async function getJobMeta(id: string) {
  const mock = await getMockJobById(id);
  if (mock) return { title: mock.title, orgName: mock.org.name };
  return isUuid(id) ? readJobMeta(id) : null;
}

// 관심 공고로 저장했는지. 실제 크리에이터·실제 공고만 DB 를 읽고, 미리보기 역할이나 목업 공고는 저장하지 않았다고 본다.
export async function isJobSaved(viewerId: string, jobId: string): Promise<boolean> {
  return isUuid(viewerId) && isUuid(jobId) ? readIsJobSaved(viewerId, jobId) : false;
}

// 브랜드 기본 웜업 템플릿. 실제 브랜드만 DB 를 읽고, 목업 브랜드나 저장한 적이 없으면 null.
export async function getWarmupTemplate(orgId: string) {
  return isUuid(orgId) ? readWarmupTemplate(orgId) : null;
}
