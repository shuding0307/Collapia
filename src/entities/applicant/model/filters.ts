import { z } from 'zod';

import {
  APPLICANT_STATUSES,
  type Applicant,
  type ApplicantFilters,
  type ApplicantView,
  type SampleFilter,
} from './types';

export const APPLICANT_VIEWS: readonly ApplicantView[] = ['board', 'list'];
export const SAMPLE_FILTERS: readonly SampleFilter[] = ['submitted', 'missing'];
export const FACE_FILTERS = ['yes', 'no'] as const;
export const APPLICANT_LANGUAGE_OPTIONS = ['ko', 'en', 'ja'] as const;

export const DEFAULT_APPLICANT_FILTERS: ApplicantFilters = {
  view: null,
  status: null,
  face: null,
  language: null,
  sample: null,
};

function pickOne<T extends string>(params: URLSearchParams, key: string, allowed: readonly T[]) {
  return z.enum(allowed as [T, ...T[]]).safeParse(params.get(key)).data ?? null;
}

// 주소의 쿼리를 필터로 바꾼다. 알 수 없는 값은 버린다 (외부 입력).
export function parseApplicantFilters(params: URLSearchParams): ApplicantFilters {
  return {
    view: pickOne(params, 'view', APPLICANT_VIEWS),
    status: pickOne(params, 'status', APPLICANT_STATUSES),
    face: pickOne(params, 'face', FACE_FILTERS),
    language: pickOne(params, 'lang', APPLICANT_LANGUAGE_OPTIONS),
    sample: pickOne(params, 'sample', SAMPLE_FILTERS),
  };
}

export function serializeApplicantFilters(filters: ApplicantFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.view) params.set('view', filters.view);
  if (filters.status) params.set('status', filters.status);
  if (filters.face) params.set('face', filters.face);
  if (filters.language) params.set('lang', filters.language);
  if (filters.sample) params.set('sample', filters.sample);
  return params;
}

// 보기·상태 칩을 뺀 "필터" 가 몇 개 적용됐는지 (모바일 필터 버튼의 숫자)
export function countActiveApplicantFilters(filters: ApplicantFilters) {
  return [filters.face, filters.language, filters.sample].filter((value) => value !== null).length;
}

// 얼굴 노출 "상관없음"으로 등록한 크리에이터는 가능·불가 둘 다에 나온다.
export function matchesApplicantFilters(applicant: Applicant, filters: ApplicantFilters) {
  const { creator } = applicant;
  if (filters.face && creator.faceVisibility !== 'any' && creator.faceVisibility !== filters.face) {
    return false;
  }
  if (filters.language && !creator.languages.includes(filters.language)) return false;
  if (filters.sample === 'submitted' && applicant.samples.length === 0) return false;
  if (filters.sample === 'missing' && applicant.samples.length > 0) return false;
  return true;
}
