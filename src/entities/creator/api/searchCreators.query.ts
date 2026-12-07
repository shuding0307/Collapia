import {
  CREATORS_PER_PAGE,
  type CreatorSearchCard,
  type CreatorSearchFilters,
} from '../model/search';

import { MOCK_CREATOR_CARDS } from './mockCreatorCards';

export interface CreatorSearchResult {
  items: CreatorSearchCard[];
  total: number;
  page: number;
  totalPages: number;
}

function matches(card: CreatorSearchCard, filters: CreatorSearchFilters) {
  if (filters.q) {
    const keyword = filters.q.toLowerCase();
    if (![card.displayName, card.headline].some((text) => text.toLowerCase().includes(keyword))) {
      return false;
    }
  }
  if (
    filters.categories.length > 0 &&
    !filters.categories.some((c) => card.categories.includes(c))
  ) {
    return false;
  }
  if (filters.platforms.length > 0 && !filters.platforms.some((p) => card.platforms.includes(p))) {
    return false;
  }
  if (filters.country && card.country !== filters.country) return false;
  if (filters.language && !card.languages.includes(filters.language)) return false;
  if (filters.face && card.faceVisibility !== 'any' && card.faceVisibility !== filters.face) {
    return false;
  }
  return true;
}

// 목업: 가짜 데이터에서 걸러 낸다. 5단계에서 searchCreators(filters) (Supabase 쿼리) 로 바꾼다.
// TODO(5단계): 조회 기록(스크래핑 탐지)·하루 열람 한도 (policy/crawling 크리에이터 열람 한도).
export async function searchCreators(filters: CreatorSearchFilters): Promise<CreatorSearchResult> {
  const matched = MOCK_CREATOR_CARDS.filter((card) => matches(card, filters));
  const totalPages = Math.max(1, Math.ceil(matched.length / CREATORS_PER_PAGE));
  const page = Math.min(filters.page, totalPages);
  const start = (page - 1) * CREATORS_PER_PAGE;
  return {
    items: matched.slice(start, start + CREATORS_PER_PAGE),
    total: matched.length,
    page,
    totalPages,
  };
}
