export const ONBOARDING_ROLES = ['creator', 'company', 'manager'] as const;
export type OnboardingRole = (typeof ONBOARDING_ROLES)[number];

export function isOnboardingRole(value: string | undefined): value is OnboardingRole {
  return ONBOARDING_ROLES.some((role) => role === value);
}

export const INDUSTRY_KEYS = [
  'beauty',
  'app',
  'food',
  'fashion',
  'game',
  'education',
  'health',
  'travel',
  'other',
] as const;
export type IndustryKey = (typeof INDUSTRY_KEYS)[number];

export interface CreatorInfoInput {
  displayName: string;
  country: string;
  languages: string[];
  categories: string[];
}

export interface CompanyInfoInput {
  brandName: string;
  website: string;
  industry: string;
  country: string;
}

export interface ManagerInfoInput {
  name: string;
  type: 'individual' | 'agency';
  agencyName: string;
}

export type CompanyAfter = 'verify' | 'start';

// 입력 한도. 정책에 값이 없는 것(활동명·회사명 등)은 DB check 와 맞춘 임시 값이다 (worklog 참고).
export const ONBOARDING_LIMITS = {
  displayName: 30,
  personName: 30,
  categoriesMax: 10,
  brandName: 80,
  agencyName: 80,
} as const;
