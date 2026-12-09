import { JOBS_PER_PAGE, type JobFilters } from '../model/filters';
import type { JobSummary } from '../model/types';

import { getMockJobs } from './mockJobs';

export interface JobListResult {
  items: JobSummary[];
  total: number;
  page: number;
  totalPages: number;
}

function matchesKeyword(job: JobSummary, keyword: string) {
  const target = keyword.toLowerCase();
  return [job.title, job.org.name, job.managerName ?? ''].some((text) =>
    text.toLowerCase().includes(target),
  );
}

export function matchesFilters(job: JobSummary, filters: JobFilters) {
  if (filters.q && !matchesKeyword(job, filters.q)) return false;
  if (filters.types.length > 0 && !filters.types.includes(job.jobType)) return false;
  if (filters.platforms.length > 0 && !filters.platforms.some((p) => job.platforms.includes(p))) {
    return false;
  }
  if (filters.face && job.faceRequirement !== filters.face) return false;
  if (filters.language && !job.languages.includes(filters.language)) return false;
  if (filters.country && !job.countries.includes(filters.country)) return false;
  if (filters.payType && job.payType !== filters.payType) return false;
  if (filters.minPay !== null && job.payUsdEquiv < filters.minPay * 100) return false;
  if (filters.maxPay !== null && job.payUsdEquiv > filters.maxPay * 100) return false;
  if (filters.hasShipping && !job.productShipping) return false;
  if (filters.sampleOptional && job.sampleRequired) return false;
  if (filters.verifiedOnly && !job.org.isVerified) return false;
  if (filters.rollingOnly && !job.isRolling) return false;
  return true;
}

// 마감 임박순: 마감일이 가까운 순, 상시모집은 맨 뒤. 인증 브랜드를 위로 올리지 않는다 (policy/brand-verification).
// DB 쿼리(readJobs 의 searchOpenJobs)도 같은 순서로 정렬한다.
export function compareJobs(sort: JobFilters['sort']) {
  return (a: JobSummary, b: JobSummary) => {
    if (sort === 'pay_desc' && a.payUsdEquiv !== b.payUsdEquiv)
      return b.payUsdEquiv - a.payUsdEquiv;
    if (sort === 'deadline' && a.daysLeft !== b.daysLeft) {
      return (a.daysLeft ?? Infinity) - (b.daysLeft ?? Infinity);
    }
    return b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id);
  };
}

// 공고 목록을 거르고 정렬해 한 페이지만 돌려준다 (목업 공고용. DB 공고는 쿼리로 거른다).
export function filterJobs(jobs: JobSummary[], filters: JobFilters): JobListResult {
  const matched = jobs.filter((job) => matchesFilters(job, filters));
  matched.sort(compareJobs(filters.sort));

  const totalPages = Math.max(1, Math.ceil(matched.length / JOBS_PER_PAGE));
  const page = Math.min(filters.page, totalPages);
  const start = (page - 1) * JOBS_PER_PAGE;

  return {
    items: matched.slice(start, start + JOBS_PER_PAGE),
    total: matched.length,
    page,
    totalPages,
  };
}

// 목업 공고만 (랜딩 등 정적 화면). DB 공고까지 보는 목록은 server.ts 의 searchJobs.
export async function getJobs(filters: JobFilters): Promise<JobListResult> {
  return filterJobs(getMockJobs(), filters);
}
