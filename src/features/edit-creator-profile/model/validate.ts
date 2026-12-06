import {
  CREATOR_CATEGORIES,
  PROFILE_COUNTRY_OPTIONS,
  PROFILE_LANGUAGE_OPTIONS,
  SOCIAL_PLATFORMS,
  type FaceVisibility,
  type SocialPlatform,
} from '@/entities/creator';

import { classifyPortfolioUrl, isSocialAccountUrl } from './links';

// 한도 숫자는 policy/accounts · API 3-3 에 있는 값을 그대로 쓴다. 정책에 없는 것(활동명·회사명 등)은 DB check 와 맞춘 임시 값.
export const LIMITS = {
  displayName: 30,
  headline: 80,
  bio: 300,
  handleMin: 3,
  handleMax: 30,
  handleLockDays: 30,
  accountLabel: 30,
  accountDescription: 300,
  companyName: 80,
  projectName: 80,
  experienceDescription: 1000,
  experienceMax: 30,
  experienceAccountsMax: 10,
  portfolioTitle: 60,
  categoriesMax: 10,
} as const;

export interface Issue {
  code:
    | 'required'
    | 'tooLong'
    | 'invalidHandle'
    | 'handleLocked'
    | 'handleTaken'
    | 'invalidAmount'
    | 'invalidUrl'
    | 'wrongPlatformUrl'
    | 'notAllowedDomain'
    | 'invalidPeriod'
    | 'tooMany'
    | 'unknownOption'
    | 'unsavedAccount';
  params?: Record<string, number>;
}
export type Issues = Record<string, Issue>;

export interface BasicInfoInput {
  displayName: string;
  headline: string;
  bio: string;
  country: string;
  languages: string[];
  faceVisibility: FaceVisibility;
  /** 화면에 입력한 금액 (통화의 기본 단위, 비우면 단가 없음) */
  rateAmount: string;
  currency: 'USD' | 'KRW' | 'EUR';
  categories: string[];
  handle: string;
}

export interface SocialAccountInput {
  id: string;
  platform: SocialPlatform;
  url: string;
  label: string;
  description: string;
}

export interface ExperienceInput {
  id: string;
  companyName: string;
  projectName: string;
  startMonth: string;
  endMonth: string;
  isCurrent: boolean;
  description: string;
  socialAccountIds: string[];
}

export interface PortfolioLinkInput {
  id: string;
  title: string;
  url: string;
}

function tooLong(value: string, max: number): Issue | null {
  return value.length > max ? { code: 'tooLong', params: { max } } : null;
}

export function validateBasicInfo(
  input: BasicInfoInput,
  context: { currentHandle: string; handleChangedAt: string | null; now: number },
): Issues {
  const issues: Issues = {};
  const name = input.displayName.trim();
  if (!name) issues.displayName = { code: 'required' };
  else {
    const long = tooLong(name, LIMITS.displayName);
    if (long) issues.displayName = long;
  }
  const headlineIssue = tooLong(input.headline.trim(), LIMITS.headline);
  if (headlineIssue) issues.headline = headlineIssue;
  const bioIssue = tooLong(input.bio.trim(), LIMITS.bio);
  if (bioIssue) issues.bio = bioIssue;
  if (!(PROFILE_COUNTRY_OPTIONS as readonly string[]).includes(input.country))
    issues.country = { code: 'required' };
  if (input.languages.length === 0) issues.languages = { code: 'required' };
  else if (
    input.languages.some((code) => !(PROFILE_LANGUAGE_OPTIONS as readonly string[]).includes(code))
  ) {
    issues.languages = { code: 'unknownOption' };
  }
  if (input.rateAmount.trim() !== '' && !/^\d{1,9}(\.\d{1,2})?$/.test(input.rateAmount.trim())) {
    issues.rateAmount = { code: 'invalidAmount' };
  }
  if (input.categories.length > LIMITS.categoriesMax)
    issues.categories = { code: 'tooMany', params: { max: LIMITS.categoriesMax } };
  else if (
    input.categories.some((value) => !(CREATOR_CATEGORIES as readonly string[]).includes(value))
  ) {
    issues.categories = { code: 'unknownOption' };
  }

  // 프로필 주소: 영문·숫자·_·. 3~30자. 바꾸는 것은 30일에 1번 (처음 한 번은 바로).
  if (input.handle !== context.currentHandle) {
    if (!/^[a-z0-9_.]{3,30}$/.test(input.handle)) issues.handle = { code: 'invalidHandle' };
    else if (context.handleChangedAt) {
      const unlockAt =
        new Date(context.handleChangedAt).getTime() + LIMITS.handleLockDays * 86_400_000;
      if (context.now < unlockAt) {
        issues.handle = {
          code: 'handleLocked',
          params: { days: Math.ceil((unlockAt - context.now) / 86_400_000) },
        };
      }
    }
  }
  return issues;
}

export function validateSocialAccounts(accounts: SocialAccountInput[]): Issues {
  const issues: Issues = {};
  accounts.forEach((account, index) => {
    const key = `accounts.${index}`;
    if (!SOCIAL_PLATFORMS.includes(account.platform))
      issues[`${key}.url`] = { code: 'unknownOption' };
    else if (!account.url.trim()) issues[`${key}.url`] = { code: 'required' };
    else if (!isSocialAccountUrl(account.platform, account.url))
      issues[`${key}.url`] = { code: 'wrongPlatformUrl' };
    const label = tooLong(account.label.trim(), LIMITS.accountLabel);
    if (label) issues[`${key}.label`] = label;
    const description = tooLong(account.description.trim(), LIMITS.accountDescription);
    if (description) issues[`${key}.description`] = description;
  });
  return issues;
}

export function validateExperiences(experiences: ExperienceInput[], accountIds: string[]): Issues {
  const issues: Issues = {};
  if (experiences.length > LIMITS.experienceMax) {
    issues.experiences = { code: 'tooMany', params: { max: LIMITS.experienceMax } };
  }
  const month = /^\d{4}-(0[1-9]|1[0-2])$/;
  experiences.forEach((experience, index) => {
    const key = `experiences.${index}`;
    const company = experience.companyName.trim();
    if (!company) issues[`${key}.companyName`] = { code: 'required' };
    else {
      const long = tooLong(company, LIMITS.companyName);
      if (long) issues[`${key}.companyName`] = long;
    }
    const project = tooLong(experience.projectName.trim(), LIMITS.projectName);
    if (project) issues[`${key}.projectName`] = project;
    if (!month.test(experience.startMonth)) issues[`${key}.startMonth`] = { code: 'required' };
    else if (!experience.isCurrent) {
      if (!month.test(experience.endMonth) || experience.endMonth < experience.startMonth) {
        issues[`${key}.endMonth`] = { code: 'invalidPeriod' };
      }
    }
    const description = tooLong(experience.description.trim(), LIMITS.experienceDescription);
    if (description) issues[`${key}.description`] = description;
    if (experience.socialAccountIds.length > LIMITS.experienceAccountsMax) {
      issues[`${key}.socialAccountIds`] = {
        code: 'tooMany',
        params: { max: LIMITS.experienceAccountsMax },
      };
    } else if (experience.socialAccountIds.some((id) => !accountIds.includes(id))) {
      issues[`${key}.socialAccountIds`] = { code: 'unknownOption' };
    }
  });
  return issues;
}

export function validatePortfolioLinks(items: PortfolioLinkInput[]): Issues {
  const issues: Issues = {};
  items.forEach((item, index) => {
    const key = `items.${index}`;
    if (!item.url.trim()) issues[`${key}.url`] = { code: 'required' };
    else if (!/^https:\/\//i.test(item.url.trim())) issues[`${key}.url`] = { code: 'invalidUrl' };
    else if (!classifyPortfolioUrl(item.url)) issues[`${key}.url`] = { code: 'notAllowedDomain' };
    const title = tooLong(item.title.trim(), LIMITS.portfolioTitle);
    if (title) issues[`${key}.title`] = title;
  });
  return issues;
}
