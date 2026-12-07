import { BRANDS_PER_PAGE, type BrandCard, type BrandFilters } from '../model/brandDirectory';

export interface BrandSearchPage {
  items: BrandCard[];
  total: number;
  page: number;
  totalPages: number;
}

function normalize(value: string) {
  return value.replace(/\s+/g, '').toLowerCase();
}

// 브랜드 목록을 거르고 정렬해 한 페이지만 돌려준다 (목업과 DB 브랜드가 같은 코드를 쓴다).
// 인증 브랜드를 위로 올리지 않는다 (policy/brand-verification): 정렬은 진행 중 공고 많은 순(기본) / 최근 공고순뿐이다.
export function filterBrands(brands: BrandCard[], filters: BrandFilters): BrandSearchPage {
  const keyword = normalize(filters.q);
  const matched = brands
    .filter(
      (brand) =>
        (keyword === '' || normalize(brand.name).includes(keyword)) &&
        (!filters.industry || brand.industry === filters.industry) &&
        (!filters.country || brand.country === filters.country) &&
        (!filters.verifiedOnly || brand.isVerified) &&
        (!filters.hasJobsOnly || brand.openJobCount > 0),
    )
    .sort((a, b) =>
      filters.sort === 'recent'
        ? b.latestJobOn.localeCompare(a.latestJobOn) || a.name.localeCompare(b.name)
        : b.openJobCount - a.openJobCount || b.latestJobOn.localeCompare(a.latestJobOn),
    );
  const totalPages = Math.max(1, Math.ceil(matched.length / BRANDS_PER_PAGE));
  const page = Math.min(filters.page, totalPages);
  const start = (page - 1) * BRANDS_PER_PAGE;
  return {
    items: matched.slice(start, start + BRANDS_PER_PAGE),
    total: matched.length,
    page,
    totalPages,
  };
}
