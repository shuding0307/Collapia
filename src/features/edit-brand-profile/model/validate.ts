import { PROFILE_COUNTRY_OPTIONS } from '@/entities/creator';
import { INDUSTRY_KEYS } from '@/entities/org';

export interface BrandProfileInput {
  name: string;
  description: string;
  website: string;
  industry: string;
  country: string;
}

// 설명 길이는 정책에 값이 없어 임시로 500자 (worklog 참고)
export const BRAND_PROFILE_LIMITS = { name: 80, description: 500 } as const;

export interface Issue {
  code: 'required' | 'tooLong' | 'invalidUrl' | 'brandNameTaken' | 'nameLocked';
  params?: Record<string, number>;
}
export type Issues = Record<string, Issue>;

export function validateBrandProfile(input: BrandProfileInput): Issues {
  const issues: Issues = {};
  const name = input.name.trim();
  if (name === '') issues.name = { code: 'required' };
  else if (name.length > BRAND_PROFILE_LIMITS.name) {
    issues.name = { code: 'tooLong', params: { max: BRAND_PROFILE_LIMITS.name } };
  }
  if (input.description.trim().length > BRAND_PROFILE_LIMITS.description) {
    issues.description = { code: 'tooLong', params: { max: BRAND_PROFILE_LIMITS.description } };
  }
  const website = input.website.trim();
  if (website === '') issues.website = { code: 'required' };
  else {
    try {
      if (new URL(website).protocol !== 'https:') issues.website = { code: 'invalidUrl' };
    } catch {
      issues.website = { code: 'invalidUrl' };
    }
  }
  if (!(INDUSTRY_KEYS as readonly string[]).includes(input.industry))
    issues.industry = { code: 'required' };
  if (!(PROFILE_COUNTRY_OPTIONS as readonly string[]).includes(input.country))
    issues.country = { code: 'required' };
  return issues;
}
