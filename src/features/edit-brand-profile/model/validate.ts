import { PROFILE_COUNTRY_OPTIONS } from '@/entities/creator';
import { INDUSTRY_KEYS } from '@/entities/org';
import { COUNTRY_TEXT_MAX, isOtherCountry } from '@/shared/config/other-country';

export interface BrandProfileInput {
  name: string;
  description: string;
  website: string;
  industry: string;
  country: string;
  /** 국가를 목록에서 못 골라 직접 적은 이름 (country 가 OTHER_COUNTRY 일 때) */
  countryText: string;
}

// 소개는 1,000자까지 (2026-12-06 결정)
export const BRAND_PROFILE_LIMITS = { name: 80, description: 1000 } as const;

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
  if (isOtherCountry(input.country)) {
    const countryText = input.countryText.trim();
    if (countryText === '') issues.country = { code: 'required' };
    else if (countryText.length > COUNTRY_TEXT_MAX)
      issues.country = { code: 'tooLong', params: { max: COUNTRY_TEXT_MAX } };
  } else if (!(PROFILE_COUNTRY_OPTIONS as readonly string[]).includes(input.country))
    issues.country = { code: 'required' };
  return issues;
}
