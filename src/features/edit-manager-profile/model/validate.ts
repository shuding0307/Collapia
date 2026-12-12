import { PROFILE_COUNTRY_OPTIONS } from '@/entities/creator';
import { MANAGER_SPECIALTIES, type ManagerType } from '@/entities/manager';
import { checkLanguages } from '@/shared/config/languages';

export const MANAGER_LIMITS = {
  displayName: 30,
  agencyName: 80,
  countriesMax: 20,
  specialtiesMax: 10,
} as const;

export interface ManagerProfileInput {
  displayName: string;
  agencyName: string;
  type: ManagerType;
  countries: string[];
  languages: string[];
  specialties: string[];
}

export type Issues = Record<string, { code: string; params?: Record<string, number> }>;

// 매니저 프로필 입력 검사 (DB 는 한도만 지켜서 여기서 칸별 오류를 만든다)
export function validateManagerProfile(input: ManagerProfileInput): Issues {
  const issues: Issues = {};
  const name = input.displayName.trim();
  if (name === '') issues.displayName = { code: 'required' };
  else if (name.length > MANAGER_LIMITS.displayName) {
    issues.displayName = { code: 'tooLong', params: { max: MANAGER_LIMITS.displayName } };
  }
  if (input.agencyName.trim().length > MANAGER_LIMITS.agencyName) {
    issues.agencyName = { code: 'tooLong', params: { max: MANAGER_LIMITS.agencyName } };
  }
  if (input.type !== 'individual' && input.type !== 'agency') issues.type = { code: 'required' };
  if (
    input.countries.length > MANAGER_LIMITS.countriesMax ||
    input.countries.some((code) => !(PROFILE_COUNTRY_OPTIONS as readonly string[]).includes(code))
  ) {
    issues.countries = { code: 'unknownOption' };
  }
  if (
    input.specialties.length > MANAGER_LIMITS.specialtiesMax ||
    input.specialties.some((value) => !(MANAGER_SPECIALTIES as readonly string[]).includes(value))
  ) {
    issues.specialties = { code: 'unknownOption' };
  }
  const languageIssue = checkLanguages(input.languages, { isRequired: true });
  if (languageIssue) issues.languages = languageIssue;
  return issues;
}
