import { z } from 'zod';

import { LANGUAGE_CODES } from '@/shared/config/languages';

import {
  FACE_REQUIREMENTS,
  JOB_PLATFORMS,
  JOB_TYPES,
  PAY_TYPES,
  type FaceRequirement,
  type JobPlatform,
  type JobType,
  type PayType,
} from './types';

export const JOB_SORTS = ['latest', 'pay_desc', 'deadline'] as const;
export type JobSort = (typeof JOB_SORTS)[number];

export const JOBS_PER_PAGE = 10;

// 필터 선택지 (공고 country 는 자유 값이라 화면에서 고를 수 있는 것만 둔다).
// 언어는 shared/config/languages 의 코드 목록으로 고른다 (직접 입력한 언어는 필터에 없다).
export const JOB_COUNTRY_OPTIONS = ['KR', 'US', 'JP'] as const;

export interface JobFilters {
  q: string;
  sort: JobSort;
  types: JobType[];
  platforms: JobPlatform[];
  face: FaceRequirement | null;
  language: string | null;
  country: string | null;
  payType: PayType | null;
  /** 달러 환산 금액 (달러 단위) */
  minPay: number | null;
  maxPay: number | null;
  hasShipping: boolean;
  sampleOptional: boolean;
  verifiedOnly: boolean;
  rollingOnly: boolean;
  page: number;
}

export const DEFAULT_JOB_FILTERS: JobFilters = {
  q: '',
  sort: 'latest',
  types: [],
  platforms: [],
  face: null,
  language: null,
  country: null,
  payType: null,
  minPay: null,
  maxPay: null,
  hasShipping: false,
  sampleOptional: false,
  verifiedOnly: false,
  rollingOnly: false,
  page: 1,
};

function pickMany<T extends string>(params: URLSearchParams, key: string, allowed: readonly T[]) {
  return allowed.filter((value) => params.getAll(key).includes(value));
}

function pickOne<T extends string>(params: URLSearchParams, key: string, allowed: readonly T[]) {
  return z.enum(allowed as [T, ...T[]]).safeParse(params.get(key)).data ?? null;
}

// 값이 없을 때 coerce 가 null 을 0 으로 바꾸지 않게, 있을 때만 파싱한다.
function pickNumber(params: URLSearchParams, key: string, schema: z.ZodType<number>) {
  const raw = params.get(key);
  if (raw === null || raw.trim() === '') return null;
  return schema.safeParse(Number(raw)).data ?? null;
}

const positiveInt = z.number().int().positive();
const nonNegativeInt = z.number().int().min(0);

// 주소의 쿼리를 필터로 바꾼다. 알 수 없는 값은 버린다 (외부 입력).
export function parseJobFilters(params: URLSearchParams): JobFilters {
  return {
    q: (params.get('q') ?? '').trim().slice(0, 100),
    sort: pickOne(params, 'sort', JOB_SORTS) ?? DEFAULT_JOB_FILTERS.sort,
    types: pickMany(params, 'type', JOB_TYPES),
    platforms: pickMany(params, 'platform', JOB_PLATFORMS),
    face: pickOne(params, 'face', FACE_REQUIREMENTS),
    language: pickOne(params, 'lang', LANGUAGE_CODES),
    country: pickOne(params, 'country', JOB_COUNTRY_OPTIONS),
    payType: pickOne(params, 'pay', PAY_TYPES),
    minPay: pickNumber(params, 'min', nonNegativeInt),
    maxPay: pickNumber(params, 'max', nonNegativeInt),
    hasShipping: params.get('shipping') === '1',
    sampleOptional: params.get('noSample') === '1',
    verifiedOnly: params.get('verified') === '1',
    rollingOnly: params.get('rolling') === '1',
    page: pickNumber(params, 'page', positiveInt) ?? 1,
  };
}

// 기본값과 같은 항목은 주소에서 뺀다.
export function serializeJobFilters(filters: JobFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.sort !== DEFAULT_JOB_FILTERS.sort) params.set('sort', filters.sort);
  filters.types.forEach((value) => params.append('type', value));
  filters.platforms.forEach((value) => params.append('platform', value));
  if (filters.face) params.set('face', filters.face);
  if (filters.language) params.set('lang', filters.language);
  if (filters.country) params.set('country', filters.country);
  if (filters.payType) params.set('pay', filters.payType);
  if (filters.minPay !== null) params.set('min', String(filters.minPay));
  if (filters.maxPay !== null) params.set('max', String(filters.maxPay));
  if (filters.hasShipping) params.set('shipping', '1');
  if (filters.sampleOptional) params.set('noSample', '1');
  if (filters.verifiedOnly) params.set('verified', '1');
  if (filters.rollingOnly) params.set('rolling', '1');
  if (filters.page > 1) params.set('page', String(filters.page));
  return params;
}

// 검색어·정렬·페이지를 뺀 "필터" 가 몇 개 적용됐는지 (모바일 필터 버튼의 숫자)
export function countActiveFilters(filters: JobFilters) {
  return [
    filters.types.length > 0,
    filters.platforms.length > 0,
    filters.face !== null,
    filters.language !== null,
    filters.country !== null,
    filters.payType !== null,
    filters.minPay !== null || filters.maxPay !== null,
    filters.hasShipping,
    filters.sampleOptional,
    filters.verifiedOnly,
    filters.rollingOnly,
  ].filter(Boolean).length;
}
