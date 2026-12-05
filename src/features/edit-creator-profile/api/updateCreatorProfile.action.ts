'use server';

import { getTranslations } from 'next-intl/server';

import { getMyCreatorProfile } from '@/entities/creator';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

import {
  validateBasicInfo,
  validateExperiences,
  validatePortfolioLinks,
  validateSocialAccounts,
  type BasicInfoInput,
  type ExperienceInput,
  type Issues,
  type PortfolioLinkInput,
  type SocialAccountInput,
} from '../model/validate';

// 프로필 편집 저장 (API 3-3). 섹션마다 따로 저장하고, 목업이라 검증까지만 한다.
// TODO(4단계): 각 섹션을 Supabase 에 저장하고 revalidateTag('creator:{handle}') 를 건다.

async function guard() {
  const [tErrors, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return { failure: fail('UNAUTHENTICATED' as const, tErrors('UNAUTHENTICATED')) };
  if (viewer.role !== 'creator')
    return { failure: fail('FORBIDDEN' as const, tErrors('FORBIDDEN')) };
  return { tErrors };
}

async function toResult(issues: Issues, tErrors: Awaited<ReturnType<typeof getTranslations>>) {
  if (Object.keys(issues).length === 0) return ok(null);
  const t = await getTranslations('editProfile.errors');
  const fieldErrors = Object.fromEntries(
    Object.entries(issues).map(([field, issue]) => [field, t(issue.code, issue.params)]),
  );
  return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), fieldErrors);
}

export async function saveBasicInfo(input: BasicInfoInput): Promise<ActionResult<null>> {
  const checked = await guard();
  if (checked.failure) return checked.failure;
  const profile = await getMyCreatorProfile();
  const issues = validateBasicInfo(input, {
    currentHandle: profile.handle,
    handleChangedAt: profile.handleChangedAt,
    now: Date.now(),
  });
  return toResult(issues, checked.tErrors);
}

export async function saveSocialAccounts(
  accounts: SocialAccountInput[],
): Promise<ActionResult<null>> {
  const checked = await guard();
  if (checked.failure) return checked.failure;
  return toResult(validateSocialAccounts(accounts), checked.tErrors);
}

export async function saveExperiences(experiences: ExperienceInput[]): Promise<ActionResult<null>> {
  const checked = await guard();
  if (checked.failure) return checked.failure;
  const profile = await getMyCreatorProfile();
  // 새로 추가한 계정은 계정 섹션을 저장할 때 id 가 생긴다. 목업에서는 임시 id("new-")도 받는다.
  const known = new Set(profile.socialAccounts.map((account) => account.id));
  const referenced = experiences.flatMap((experience) => experience.socialAccountIds);
  const accountIds = [...known, ...referenced.filter((id) => id.startsWith('new-'))];
  return toResult(validateExperiences(experiences, accountIds), checked.tErrors);
}

export async function savePortfolioLinks(items: PortfolioLinkInput[]): Promise<ActionResult<null>> {
  const checked = await guard();
  if (checked.failure) return checked.failure;
  return toResult(validatePortfolioLinks(items), checked.tErrors);
}

export async function saveSearchSetting(isIndexable: boolean): Promise<ActionResult<null>> {
  const checked = await guard();
  if (checked.failure) return checked.failure;
  return typeof isIndexable === 'boolean'
    ? ok(null)
    : fail('VALIDATION_FAILED', checked.tErrors('VALIDATION_FAILED'));
}
