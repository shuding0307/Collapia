import type { BrandCard, BrandFilters } from '../model/brandDirectory';

export interface BrandSearchPage {
  items: BrandCard[];
  total: number;
  page: number;
  totalPages: number;
}

function normalize(value: string) {
  return value.replace(/\s+/g, '').toLowerCase();
}

// 인증 브랜드를 위로 올리지 않는다 (policy/brand-verification): 정렬은 진행 중 공고 많은 순(기본) / 최근 공고순뿐이다.
// DB 쿼리(readBrandCards 의 searchBrandCards)도 같은 순서로 정렬한다.
export function compareBrands(sort: BrandFilters['sort']) {
  return (a: BrandCard, b: BrandCard) =>
    (sort === 'jobs' ? b.openJobCount - a.openJobCount : 0) ||
    b.latestJobOn.localeCompare(a.latestJobOn) ||
    a.name.localeCompare(b.name);
}

export function matchesBrandFilters(brand: BrandCard, filters: BrandFilters) {
  const keyword = normalize(filters.q);
  return (
    (keyword === '' || normalize(brand.name).includes(keyword)) &&
    (!filters.industry || brand.industry === filters.industry) &&
    (!filters.country || brand.country === filters.country) &&
    (!filters.verifiedOnly || brand.isVerified) &&
    (!filters.hasJobsOnly || brand.openJobCount > 0)
  );
}
