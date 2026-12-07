'use server';

import { parseCreatorFilters, searchCreators } from '@/entities/creator';

// 모바일 필터 시트의 "크리에이터 n명 보기" 숫자용. 주소 쿼리 문자열을 받아 개수만 돌려준다.
export async function countCreators(query: string): Promise<number> {
  const filters = parseCreatorFilters(new URLSearchParams(query.slice(0, 1000)));
  return (await searchCreators(filters)).total;
}
