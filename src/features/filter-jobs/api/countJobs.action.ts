'use server';

import { getJobs, parseJobFilters } from '@/entities/job';

// 모바일 필터 시트의 "공고 n개 보기" 숫자용. 주소 쿼리 문자열을 받아 개수만 돌려준다.
export async function countJobs(query: string): Promise<number> {
  const filters = parseJobFilters(new URLSearchParams(query.slice(0, 1000)));
  return (await getJobs(filters)).total;
}
