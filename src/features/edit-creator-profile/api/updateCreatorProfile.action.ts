'use server';

import { getTranslations } from 'next-intl/server';

import { getMyCreatorProfile } from '@/entities/creator/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { getAvatarUrl, isOwnAvatarPath } from '@/shared/api/uploads/avatar';
import { removeAvatarFile } from '@/shared/api/uploads/avatar.server';
import { normalizeLanguages } from '@/shared/config/languages';
import { fail, isUuid, ok, type ActionResult } from '@/shared/lib';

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

import {
  saveBasicInfoDb,
  saveExperiencesDb,
  savePortfolioDb,
  saveSearchSettingDb,
  saveSocialAccountsDb,
  type SaveOutcome,
} from './creatorProfileDb';

// 프로필 편집 저장 (API 3-3). 섹션마다 따로 저장한다.
// 실제 로그인 계정은 DB 에 저장하고, 미리보기 역할(가짜 id)은 검증까지만 하는 목업이다.
// TODO(5단계): 저장 뒤 revalidateTag('creator:{handle}') — 공개 프로필을 캐시하게 되면 건다.

type IdMap = { idMap: Record<string, string> };

async function guard() {
  const [tErrors, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return { failure: fail('UNAUTHENTICATED' as const, tErrors('UNAUTHENTICATED')) };
  if (viewer.role !== 'creator')
    return { failure: fail('FORBIDDEN' as const, tErrors('FORBIDDEN')) };
  return { tErrors, viewer, isReal: isUuid(viewer.id) };
}

type Guarded = Exclude<Awaited<ReturnType<typeof guard>>, { failure: unknown }>;

async function issuesToFailure(issues: Issues, tErrors: Guarded['tErrors']) {
  const t = await getTranslations('editProfile.errors');
  const fieldErrors = Object.fromEntries(
    Object.entries(issues).map(([field, issue]) => [field, t(issue.code, issue.params)]),
  );
  return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), fieldErrors);
}

async function toResult(issues: Issues, tErrors: Guarded['tErrors']) {
  if (Object.keys(issues).length === 0) return ok(null);
  return issuesToFailure(issues, tErrors);
}

async function outcomeToResult<T>(
  outcome: SaveOutcome,
  tErrors: Guarded['tErrors'],
  data: T,
): Promise<ActionResult<T>> {
  if (outcome.issues && Object.keys(outcome.issues).length > 0) {
    return issuesToFailure(outcome.issues, tErrors);
  }
  if (outcome.error) return fail(outcome.error, tErrors(outcome.error));
  return ok(data);
}

export async function saveBasicInfo(raw: BasicInfoInput): Promise<ActionResult<null>> {
  const input = { ...raw, languages: normalizeLanguages(raw.languages) };
  const checked = await guard();
  if (checked.failure) return checked.failure;
  if (checked.isReal) {
    return outcomeToResult(await saveBasicInfoDb(checked.viewer.id, input), checked.tErrors, null);
  }
  const profile = await getMyCreatorProfile(checked.viewer.id);
  if (!profile) return fail('NOT_FOUND', checked.tErrors('NOT_FOUND'));
  const issues = validateBasicInfo(input, {
    currentHandle: profile.handle,
    handleChangedAt: profile.handleChangedAt,
    now: Date.now(),
  });
  return toResult(issues, checked.tErrors);
}

export async function saveSocialAccounts(
  accounts: SocialAccountInput[],
): Promise<ActionResult<IdMap>> {
  const checked = await guard();
  if (checked.failure) return checked.failure;
  if (checked.isReal) {
    const outcome = await saveSocialAccountsDb(checked.viewer.id, accounts);
    return outcomeToResult(outcome, checked.tErrors, { idMap: outcome.idMap ?? {} });
  }
  const result = await toResult(validateSocialAccounts(accounts), checked.tErrors);
  return result.ok ? ok({ idMap: {} }) : result;
}

export async function saveExperiences(
  experiences: ExperienceInput[],
): Promise<ActionResult<IdMap>> {
  const checked = await guard();
  if (checked.failure) return checked.failure;
  if (checked.isReal) {
    const outcome = await saveExperiencesDb(checked.viewer.id, experiences);
    return outcomeToResult(outcome, checked.tErrors, { idMap: outcome.idMap ?? {} });
  }
  const profile = await getMyCreatorProfile(checked.viewer.id);
  if (!profile) return fail('NOT_FOUND', checked.tErrors('NOT_FOUND'));
  // 목업에서는 새로 추가한 계정의 임시 id("new-")도 받는다.
  const known = new Set(profile.socialAccounts.map((account) => account.id));
  const referenced = experiences.flatMap((experience) => experience.socialAccountIds);
  const accountIds = [...known, ...referenced.filter((id) => id.startsWith('new-'))];
  const result = await toResult(validateExperiences(experiences, accountIds), checked.tErrors);
  return result.ok ? ok({ idMap: {} }) : result;
}

export async function savePortfolioLinks(
  items: PortfolioLinkInput[],
): Promise<ActionResult<IdMap>> {
  const checked = await guard();
  if (checked.failure) return checked.failure;
  if (checked.isReal) {
    const outcome = await savePortfolioDb(checked.viewer.id, items);
    return outcomeToResult(outcome, checked.tErrors, { idMap: outcome.idMap ?? {} });
  }
  const result = await toResult(validatePortfolioLinks(items), checked.tErrors);
  return result.ok ? ok({ idMap: {} }) : result;
}

export async function saveSearchSetting(isIndexable: boolean): Promise<ActionResult<null>> {
  const checked = await guard();
  if (checked.failure) return checked.failure;
  if (typeof isIndexable !== 'boolean')
    return fail('VALIDATION_FAILED', checked.tErrors('VALIDATION_FAILED'));
  if (checked.isReal) {
    return outcomeToResult(
      await saveSearchSettingDb(checked.viewer.id, isIndexable),
      checked.tErrors,
      null,
    );
  }
  return ok(null);
}

// 프로필 사진 바꾸기·지우기. 파일은 업로드 파이프라인(/api/uploads/*)이 이미 검증해 두었고, 여기서는 내 경로인지 확인하고 연결만 한다.
// 이전 사진 파일은 지운다 (실패해도 넘어가고 남은 파일은 정리 작업이 치운다).
export async function saveAvatar(
  path: string | null,
): Promise<ActionResult<{ avatarUrl: string | null }>> {
  const checked = await guard();
  if (checked.failure) return checked.failure;
  if (!checked.isReal) return ok({ avatarUrl: null });

  const userId = checked.viewer.id;
  if (path !== null && !isOwnAvatarPath(path, userId)) {
    return fail('VALIDATION_FAILED', checked.tErrors('VALIDATION_FAILED'));
  }

  const supabase = await createSupabaseServerClient();
  const { data: current } = await supabase
    .from('profiles')
    .select('avatar_path')
    .eq('id', userId)
    .maybeSingle();
  const { error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', userId);
  if (error) return fail('INTERNAL', checked.tErrors('INTERNAL'));

  if (current?.avatar_path && current.avatar_path !== path) {
    await removeAvatarFile(userId, current.avatar_path);
  }
  return ok({ avatarUrl: getAvatarUrl(path) });
}
