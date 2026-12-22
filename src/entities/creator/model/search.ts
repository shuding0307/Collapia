import { z } from 'zod';

import { LANGUAGE_CODES } from '@/shared/config/languages';

import {
  CREATOR_CATEGORIES,
  PROFILE_COUNTRY_OPTIONS,
  SOCIAL_PLATFORMS,
  type CreatorCategory,
  type FaceVisibility,
  type SocialPlatform,
} from './types';

// 06 크리에이터 찾기 카드: 최소 정보만. 평균 조회수·선정 수·선정률은 넣지 않는다 (spec/creator-search).
export interface CreatorSearchCard {
  /** 프로필 주소 (handle) */
  id: string;
  displayName: string;
  country: string;
  languages: string[];
  categories: CreatorCategory[];
  faceVisibility: FaceVisibility;
  /** 등록한 SNS 플랫폼 (필터용, 카드에는 안 보인다) */
  platforms: SocialPlatform[];
  /** 키워드 검색용 한 줄 소개 (카드에는 안 보인다) */
  headline: string;
}

// 한 페이지에 20명 (policy/reports-and-sanctions 크리에이터 찾기 조회 제한)
export const CREATORS_PER_PAGE = 20;

// 얼굴 노출 필터: "가능" / "불가". 아무것도 안 고르면 상관없음. 상관없음으로 등록한 크리에이터는 둘 다에 나온다.
export const FACE_FILTERS = ['yes', 'no'] as const;
export type FaceFilter = (typeof FACE_FILTERS)[number];

export interface CreatorSearchFilters {
  q: string;
  categories: CreatorCategory[];
  platforms: SocialPlatform[];
  country: string | null;
  language: string | null;
  face: FaceFilter | null;
  page: number;
}

export const DEFAULT_CREATOR_FILTERS: CreatorSearchFilters = {
  q: '',
  categories: [],
  platforms: [],
  country: null,
  language: null,
  face: null,
  page: 1,
};

function pickMany<T extends string>(params: URLSearchParams, key: string, allowed: readonly T[]) {
  return allowed.filter((value) => params.getAll(key).includes(value));
}

function pickOne<T extends string>(params: URLSearchParams, key: string, allowed: readonly T[]) {
  return z.enum(allowed as [T, ...T[]]).safeParse(params.get(key)).data ?? null;
}

// 주소의 쿼리를 필터로 바꾼다. 알 수 없는 값은 버린다 (외부 입력).
export function parseCreatorFilters(params: URLSearchParams): CreatorSearchFilters {
  const rawPage = params.get('page');
  const page = rawPage === null ? NaN : Number(rawPage);
  return {
    q: (params.get('q') ?? '').trim().slice(0, 100),
    categories: pickMany(params, 'category', CREATOR_CATEGORIES),
    platforms: pickMany(params, 'platform', SOCIAL_PLATFORMS),
    country: pickOne(params, 'country', PROFILE_COUNTRY_OPTIONS),
    language: pickOne(params, 'lang', LANGUAGE_CODES),
    face: pickOne(params, 'face', FACE_FILTERS),
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

// 기본값과 같은 항목은 주소에서 뺀다.
export function serializeCreatorFilters(filters: CreatorSearchFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  filters.categories.forEach((value) => params.append('category', value));
  filters.platforms.forEach((value) => params.append('platform', value));
  if (filters.country) params.set('country', filters.country);
  if (filters.language) params.set('lang', filters.language);
  if (filters.face) params.set('face', filters.face);
  if (filters.page > 1) params.set('page', String(filters.page));
  return params;
}

// 검색어·페이지를 뺀 "필터" 가 몇 개 적용됐는지 (모바일 필터 버튼의 숫자)
export function countActiveCreatorFilters(filters: CreatorSearchFilters) {
  return [
    filters.categories.length > 0,
    filters.platforms.length > 0,
    filters.country !== null,
    filters.language !== null,
    filters.face !== null,
  ].filter(Boolean).length;
}

export interface CreatorSearchResult {
  items: CreatorSearchCard[];
  total: number;
  page: number;
  totalPages: number;
}
