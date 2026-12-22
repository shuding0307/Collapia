import { z } from 'zod';

import { INDUSTRY_KEYS } from './industries';

// 17 브랜드 둘러보기 카드: 로고, 이름, 인증 배지(인증된 브랜드만), 업종·국가, 진행 중 공고 수, 평균 별점(후기 3개 이상)
export interface BrandCard {
  slug: string;
  name: string;
  logoUrl?: string | null;
  industry: string;
  country: string;
  /** 직접 적은 국가명 (country 가 ZZ 일 때) */
  countryText?: string | null;
  openJobCount: number;
  reviewCount: number;
  /** 후기가 3개 이상일 때만 값이 있다 */
  average: number | null;
  /** 가장 최근에 공고를 올린 날 ("YYYY-MM-DD") */
  latestJobOn: string;
  isVerified: boolean;
}

export const BRANDS_PER_PAGE = 8;

export const BRAND_SORTS = ['jobs', 'recent'] as const;
export type BrandSort = (typeof BRAND_SORTS)[number];

export const BRAND_COUNTRY_OPTIONS = ['KR', 'US', 'JP', 'GB', 'SG', 'CA', 'AU'] as const;

export interface BrandFilters {
  q: string;
  sort: BrandSort;
  industry: string | null;
  country: string | null;
  verifiedOnly: boolean;
  /** 기본으로 켜져 있다 (와이어프레임 17) */
  hasJobsOnly: boolean;
  page: number;
}

export const DEFAULT_BRAND_FILTERS: BrandFilters = {
  q: '',
  sort: 'jobs',
  industry: null,
  country: null,
  verifiedOnly: false,
  hasJobsOnly: true,
  page: 1,
};

function pickOne<T extends string>(params: URLSearchParams, key: string, allowed: readonly T[]) {
  return z.enum(allowed as [T, ...T[]]).safeParse(params.get(key)).data ?? null;
}

// 주소의 쿼리를 필터로 바꾼다. 알 수 없는 값은 버린다 (외부 입력).
export function parseBrandFilters(params: URLSearchParams): BrandFilters {
  const rawPage = params.get('page');
  const page = rawPage === null ? NaN : Number(rawPage);
  return {
    q: (params.get('q') ?? '').trim().slice(0, 100),
    sort: pickOne(params, 'sort', BRAND_SORTS) ?? DEFAULT_BRAND_FILTERS.sort,
    industry: pickOne(params, 'industry', INDUSTRY_KEYS),
    country: pickOne(params, 'country', BRAND_COUNTRY_OPTIONS),
    verifiedOnly: params.get('verified') === '1',
    hasJobsOnly: params.get('jobs') !== '0',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

// 기본값과 같은 항목은 주소에서 뺀다.
export function serializeBrandFilters(filters: BrandFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.sort !== DEFAULT_BRAND_FILTERS.sort) params.set('sort', filters.sort);
  if (filters.industry) params.set('industry', filters.industry);
  if (filters.country) params.set('country', filters.country);
  if (filters.verifiedOnly) params.set('verified', '1');
  if (!filters.hasJobsOnly) params.set('jobs', '0');
  if (filters.page > 1) params.set('page', String(filters.page));
  return params;
}

// 필터 없는 첫 페이지만 검색엔진에 색인한다 (policy/crawling)
export function isUnfilteredBrandQuery(filters: BrandFilters) {
  return serializeBrandFilters({ ...filters, page: 1 }).toString() === '';
}

export interface BrandSearchPage {
  items: BrandCard[];
  total: number;
  page: number;
  totalPages: number;
}
