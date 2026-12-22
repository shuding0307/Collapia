import 'server-only';

import { isUuid } from '@/shared/lib';

import { JOBS_PER_PAGE, type JobFilters } from '../model/filters';
import type { JobListResult, StudioJobRow } from '../model/list';
import type { JobDetail, JobSummary } from '../model/types';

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

// DB(jobs)에서 읽는다 (open 은 공개, draft·closed 는 멤버만 — RLS). 쿠키를 읽으므로 <Suspense> 안에서 부른다.
export async function getJobById(id: string): Promise<JobDetail | null> {
  return isUuid(id) ? readJobById(id) : null;
}

// 운영팀이 숨긴 공고인지 (공고 상세가 404 대신 "숨긴 공고예요"를 보여줄 때)
export async function isJobHidden(id: string): Promise<boolean> {
  return isUuid(id) ? readJobIsHidden(id) : false;
}

// 공고 찾기 목록: DB 의 게시 중 공고를 쿼리로 거르고 정렬해 한 페이지씩 보여 준다.
// 2쪽부터는 개수를 먼저 세서 없는 페이지면 마지막 페이지를 보여준다.
export async function searchJobs(filters: JobFilters): Promise<JobListResult> {
  let page = filters.page;
  if (page > 1) {
    const { total } = await searchOpenJobs(filters, 0);
    page = Math.min(page, Math.max(1, Math.ceil(total / JOBS_PER_PAGE)));
  }
  const { jobs, total } = await searchOpenJobs(filters, page * JOBS_PER_PAGE);
  const start = (page - 1) * JOBS_PER_PAGE;
  return {
    items: jobs.slice(start, start + JOBS_PER_PAGE),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / JOBS_PER_PAGE)),
  };
}

// 조건에 맞는 공고 수 (모바일 필터 시트의 "공고 n개 보기")
export async function countJobs(filters: JobFilters): Promise<number> {
  return (await searchOpenJobs(filters, 0)).total;
}

// 한 브랜드의 게시 중 공고 (최신순)
export async function listOrgJobs(orgId: string): Promise<JobSummary[]> {
  return isUuid(orgId) ? readOpenJobs({ orgId }) : [];
}

// 내 브랜드들의 공고 (게시 중, 임시저장, 마감 순)
export async function listStudioJobs(orgIds: string[]): Promise<StudioJobRow[]> {
  const rows = await readStudioJobs(orgIds.filter(isUuid));
  return (['open', 'draft', 'closed'] as const).flatMap((status) =>
    rows.filter((row) => row.status === status),
  );
}

// 검색엔진용 메타데이터. 쿠키를 읽지 않는다. 제목은 그 주소 언어의 버전 (없으면 다른 언어)
export async function getJobMeta(id: string, locale: string) {
  return isUuid(id) ? readJobMeta(id, locale) : null;
}

// 관심 공고로 저장했는지.
export async function isJobSaved(viewerId: string, jobId: string): Promise<boolean> {
  return isUuid(viewerId) && isUuid(jobId) ? readIsJobSaved(viewerId, jobId) : false;
}

// 브랜드 기본 웜업 템플릿. 저장한 적이 없으면 null.
export async function getWarmupTemplate(orgId: string) {
  return isUuid(orgId) ? readWarmupTemplate(orgId) : null;
}
