import { BRANDS_PER_PAGE, type BrandCard, type BrandFilters } from '../model/brandDirectory';

import { MOCK_BRAND_DIRECTORY } from './mockBrandDirectory';

export interface BrandSearchPage {
  items: BrandCard[];
  total: number;
  page: number;
  totalPages: number;
}

function normalize(value: string) {
  return value.replace(/\s+/g, '').toLowerCase();
}

// 목업: 가짜 데이터에서 걸러 낸다. 5단계에서 listBrands(filters) (Supabase 쿼리) 로 바꾼다.
// 인증 브랜드를 위로 올리지 않는다 (policy/brand-verification): 정렬은 진행 중 공고 많은 순(기본) / 최근 공고순뿐이다.
export async function searchBrandDirectory(filters: BrandFilters): Promise<BrandSearchPage> {
  const keyword = normalize(filters.q);
  const matched = MOCK_BRAND_DIRECTORY.filter(
    (brand) =>
      (keyword === '' || normalize(brand.name).includes(keyword)) &&
      (!filters.industry || brand.industry === filters.industry) &&
      (!filters.country || brand.country === filters.country) &&
      (!filters.verifiedOnly || brand.isVerified) &&
      (!filters.hasJobsOnly || brand.openJobCount > 0),
  ).sort((a, b) =>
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
