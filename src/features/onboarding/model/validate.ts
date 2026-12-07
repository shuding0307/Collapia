import { CREATOR_CATEGORIES, PROFILE_COUNTRY_OPTIONS } from '@/entities/creator';
import { INDUSTRY_KEYS } from '@/entities/org';
import { checkLanguages as checkLanguageList } from '@/shared/config/languages';

import {
  ONBOARDING_LIMITS,
  type CompanyInfoInput,
  type CreatorInfoInput,
  type ManagerInfoInput,
} from './types';

export interface Issue {
  code:
    | 'required'
    | 'tooLong'
    | 'tooMany'
    | 'invalidUrl'
    | 'unknownOption'
    | 'brandNameTaken'
    | 'termsAckRequired';
  params?: Record<string, number>;
}
export type Issues = Record<string, Issue>;

function checkText(issues: Issues, field: string, value: string, max: number, required: boolean) {
  const text = value.trim();
  if (required && text === '') issues[field] = { code: 'required' };
  else if (text.length > max) issues[field] = { code: 'tooLong', params: { max } };
}

function checkCountry(issues: Issues, country: string) {
  if (!(PROFILE_COUNTRY_OPTIONS as readonly string[]).includes(country))
    issues.country = { code: 'required' };
}

// 사용 언어는 목록 코드나 직접 입력한 글자 모두 받는다 (shared/config/languages).
function checkLanguages(issues: Issues, languages: string[]) {
  const issue = checkLanguageList(languages, { isRequired: true });
  if (issue) issues.languages = issue;
}

export function validateCreatorInfo(input: CreatorInfoInput): Issues {
  const issues: Issues = {};
  checkText(issues, 'displayName', input.displayName, ONBOARDING_LIMITS.displayName, true);
  checkCountry(issues, input.country);
  checkLanguages(issues, input.languages);
  if (input.categories.length > ONBOARDING_LIMITS.categoriesMax) {
    issues.categories = { code: 'tooMany', params: { max: ONBOARDING_LIMITS.categoriesMax } };
  } else if (
    input.categories.some((value) => !(CREATOR_CATEGORIES as readonly string[]).includes(value))
  ) {
    issues.categories = { code: 'unknownOption' };
  }
  return issues;
}

export function validateCompanyInfo(input: CompanyInfoInput): Issues {
  const issues: Issues = {};
  checkText(issues, 'brandName', input.brandName, ONBOARDING_LIMITS.brandName, true);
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
  checkCountry(issues, input.country);
  if (!input.termsAck) issues.termsAck = { code: 'termsAckRequired' };
  return issues;
}

export function validateManagerInfo(input: ManagerInfoInput): Issues {
  const issues: Issues = {};
  checkText(issues, 'name', input.name, ONBOARDING_LIMITS.personName, true);
  checkText(issues, 'agencyName', input.agencyName, ONBOARDING_LIMITS.agencyName, false);
  if (input.type !== 'individual' && input.type !== 'agency')
    issues.type = { code: 'unknownOption' };
  if (!input.termsAck) issues.termsAck = { code: 'termsAckRequired' };
  return issues;
}
