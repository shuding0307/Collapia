import 'server-only';

import { isUuid } from '@/shared/lib';

import type { CreatorSearchFilters } from '../model/search';

import { readCountCreators, readSearchCreators } from './readCreatorSearch';
import { searchCreators as searchMock, type CreatorSearchResult } from './searchCreators.query';

// 실제 로그인 계정(uuid)은 DB 의 크리에이터를, 미리보기 역할은 목업을 검색한다. 인증된 회사·매니저인지는 DB 함수와 부르는 쪽이 확인한다.
export async function searchCreatorsFor(
  viewerId: string,
  filters: CreatorSearchFilters,
): Promise<CreatorSearchResult & { limited: boolean }> {
  if (!isUuid(viewerId)) return { ...(await searchMock(filters)), limited: false };
  return readSearchCreators(filters);
}

// 필터에 맞는 크리에이터 수 (명단·열람 한도 없음)
export async function countCreatorsFor(
  viewerId: string,
  filters: CreatorSearchFilters,
): Promise<number> {
  if (!isUuid(viewerId)) return (await searchMock(filters)).total;
  return readCountCreators(filters);
}
