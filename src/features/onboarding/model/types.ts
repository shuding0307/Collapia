export const ONBOARDING_ROLES = ['creator', 'company', 'manager'] as const;
export type OnboardingRole = (typeof ONBOARDING_ROLES)[number];

// 사전 신청 모드에서 회사 가입만 열어 둔 동안은 회사만 고를 수 있다 (shared/config/prelaunch).
export function openOnboardingRoles(isCompanyOnly: boolean): readonly OnboardingRole[] {
  return isCompanyOnly ? ['company'] : ONBOARDING_ROLES;
}

export function isOnboardingRole(value: string | undefined): value is OnboardingRole {
  return ONBOARDING_ROLES.some((role) => role === value);
}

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
  /** 국가를 목록에서 못 골라 직접 적은 이름 (country 가 OTHER_COUNTRY 일 때) */
  countryText: string;
  /** "협업 조건을 지킵니다" 동의 (필수) */
  termsAck: boolean;
  /** "이 회사를 대표해 브랜드 페이지를 만들 권한이 있다" 동의 (필수) */
  representativeAck: boolean;
}

export interface ManagerInfoInput {
  name: string;
  type: 'individual' | 'agency';
  agencyName: string;
  /** "협업 조건을 지킵니다" 동의 (필수) */
  termsAck: boolean;
}

/** 기존 브랜드에 합류 (정책: 계정·역할 > 회사 가입) */
export interface JoinBrandInput {
  /** 내 이름 */
  name: string;
  /** 합류할 브랜드 id */
  orgId: string;
  termsAck: boolean;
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
