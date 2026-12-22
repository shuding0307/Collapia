import 'server-only';

import type { CreatorSearchFilters, CreatorSearchResult } from '../model/search';

import { readCountCreators, readSearchCreators } from './readCreatorSearch';

// DB 의 크리에이터를 검색한다. 인증된 회사·매니저인지는 DB 함수와 부르는 쪽이 확인한다.
export async function searchCreatorsFor(
  filters: CreatorSearchFilters,
): Promise<CreatorSearchResult & { limited: boolean }> {
  return readSearchCreators(filters);
}

// 필터에 맞는 크리에이터 수 (명단·열람 한도 없음)
export async function countCreatorsFor(filters: CreatorSearchFilters): Promise<number> {
  return readCountCreators(filters);
}
