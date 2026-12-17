import 'server-only';

import { isUuid } from '@/shared/lib';

import { JOBS_PER_PAGE, type JobFilters } from '../model/filters';
import type { JobDetail, JobSummary } from '../model/types';

import { getMockJobById } from './getJobById.query';
import { compareJobs, matchesFilters, type JobListResult } from './getJobs.query';
import { listMockOrgJobs } from './listOrgJobs.query';
import { listMockStudioJobs, type StudioJobRow } from './listStudioJobs.query';
import { getMockJobs } from './mockJobs';
import {
  readJobById,
  readJobIsHidden,
  readJobMeta,
  readOpenJobs,
  readStudioJobs,
  searchOpenJobs,
} from './readJobs';
import { readIsJobSaved } from './savedJobs';
import { readWarmupTemplate } from './warmupTemplate';

// 목업 공고면 가짜 데이터, 아니면 DB(jobs)에서 읽는다 (open 은 공개, draft·closed 는 멤버만 — RLS).
// 쿠키를 읽으므로 <Suspense> 안에서 부른다.
export async function getJobById(id: string): Promise<JobDetail | null> {
  return (await getMockJobById(id)) ?? (isUuid(id) ? readJobById(id) : null);
}

// 운영팀이 숨긴 공고인지 (공고 상세가 404 대신 "숨긴 공고예요"를 보여줄 때)
export async function isJobHidden(id: string): Promise<boolean> {
  return isUuid(id) ? readJobIsHidden(id) : false;
}

// 공고 찾기 목록: DB 의 게시 중 공고는 쿼리로 거르고, 목업 공고는 같은 필터로 걸러 함께 정렬한다.
// 목업과 섞어 정렬하므로 요청한 페이지 끝까지의 DB 공고를 읽는다. 2쪽부터는 개수를 먼저 세서 없는 페이지면 마지막 페이지를 보여준다.
export async function searchJobs(filters: JobFilters): Promise<JobListResult> {
  const mocks = getMockJobs().filter((job) => matchesFilters(job, filters));
  let page = filters.page;
  if (page > 1) {
    const { total } = await searchOpenJobs(filters, 0);
    page = Math.min(page, Math.max(1, Math.ceil((total + mocks.length) / JOBS_PER_PAGE)));
  }
  const real = await searchOpenJobs(filters, page * JOBS_PER_PAGE);
  const total = real.total + mocks.length;
  const start = (page - 1) * JOBS_PER_PAGE;
  const merged = [...mocks, ...real.jobs].sort(compareJobs(filters.sort));
  return {
    items: merged.slice(start, start + JOBS_PER_PAGE),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / JOBS_PER_PAGE)),
  };
}

// 조건에 맞는 공고 수 (모바일 필터 시트의 "공고 n개 보기")
export async function countJobs(filters: JobFilters): Promise<number> {
  const mocks = getMockJobs().filter((job) => matchesFilters(job, filters));
  return (await searchOpenJobs(filters, 0)).total + mocks.length;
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

// 검색엔진용 메타데이터. 쿠키를 읽지 않는다. 제목은 그 주소 언어의 버전 (없으면 다른 언어)
export async function getJobMeta(id: string, locale: string) {
  const mock = await getMockJobById(id);
  if (mock) return { title: mock.title, brief: mock.brief, orgName: mock.org.name };
  return isUuid(id) ? readJobMeta(id, locale) : null;
}

// 관심 공고로 저장했는지. 실제 크리에이터·실제 공고만 DB 를 읽고, 미리보기 역할이나 목업 공고는 저장하지 않았다고 본다.
export async function isJobSaved(viewerId: string, jobId: string): Promise<boolean> {
  return isUuid(viewerId) && isUuid(jobId) ? readIsJobSaved(viewerId, jobId) : false;
}

// 브랜드 기본 웜업 템플릿. 실제 브랜드만 DB 를 읽고, 목업 브랜드나 저장한 적이 없으면 null.
export async function getWarmupTemplate(orgId: string) {
  return isUuid(orgId) ? readWarmupTemplate(orgId) : null;
}
