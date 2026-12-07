import { PROFILE_COUNTRY_OPTIONS } from '@/entities/creator';
import { INDUSTRY_KEYS } from '@/entities/org';

export interface NewBrandInput {
  name: string;
  website: string;
  industry: string;
  country: string;
}

export const NEW_BRAND_LIMITS = { name: 80 } as const;

export interface Issue {
  code: 'required' | 'tooLong' | 'invalidUrl' | 'brandNameTaken';
  params?: Record<string, number>;
}
export type Issues = Record<string, Issue>;

export function validateNewBrand(input: NewBrandInput): Issues {
  const issues: Issues = {};
  const name = input.name.trim();
  if (name === '') issues.name = { code: 'required' };
  else if (name.length > NEW_BRAND_LIMITS.name) {
    issues.name = { code: 'tooLong', params: { max: NEW_BRAND_LIMITS.name } };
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
  if (!(INDUSTRY_KEYS as readonly string[]).includes(input.industry)) {
    issues.industry = { code: 'required' };
  }
  if (!(PROFILE_COUNTRY_OPTIONS as readonly string[]).includes(input.country)) {
    issues.country = { code: 'required' };
  }
  return issues;
}
