'use server';

import { getTranslations } from 'next-intl/server';

import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { getAvatarUrl, isOwnAvatarPath } from '@/shared/api/uploads/avatar';
import { removeAvatarFile } from '@/shared/api/uploads/avatar.server';
import { normalizeLanguages } from '@/shared/config/languages';
import { fail, ok, type ActionResult } from '@/shared/lib';

import {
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
// TODO(5단계): 저장 뒤 revalidateTag('creator:{handle}') — 공개 프로필을 캐시하게 되면 건다.

type IdMap = { idMap: Record<string, string> };

async function guard() {
  const [tErrors, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return { failure: fail('UNAUTHENTICATED' as const, tErrors('UNAUTHENTICATED')) };
  if (viewer.role !== 'creator')
    return { failure: fail('FORBIDDEN' as const, tErrors('FORBIDDEN')) };
  return { tErrors, viewer };
}

type Guarded = Exclude<Awaited<ReturnType<typeof guard>>, { failure: unknown }>;

async function issuesToFailure(issues: Issues, tErrors: Guarded['tErrors']) {
  const t = await getTranslations('editProfile.errors');
  const fieldErrors = Object.fromEntries(
    Object.entries(issues).map(([field, issue]) => [field, t(issue.code, issue.params)]),
  );
  return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), fieldErrors);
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
  return outcomeToResult(await saveBasicInfoDb(checked.viewer.id, input), checked.tErrors, null);
}

export async function saveSocialAccounts(
  accounts: SocialAccountInput[],
): Promise<ActionResult<IdMap>> {
  const checked = await guard();
  if (checked.failure) return checked.failure;
  const outcome = await saveSocialAccountsDb(checked.viewer.id, accounts);
  return outcomeToResult(outcome, checked.tErrors, { idMap: outcome.idMap ?? {} });
}

export async function saveExperiences(
  experiences: ExperienceInput[],
): Promise<ActionResult<IdMap>> {
  const checked = await guard();
  if (checked.failure) return checked.failure;
  const outcome = await saveExperiencesDb(checked.viewer.id, experiences);
  return outcomeToResult(outcome, checked.tErrors, { idMap: outcome.idMap ?? {} });
}

export async function savePortfolioLinks(
  items: PortfolioLinkInput[],
): Promise<ActionResult<IdMap>> {
  const checked = await guard();
  if (checked.failure) return checked.failure;
  const outcome = await savePortfolioDb(checked.viewer.id, items);
  return outcomeToResult(outcome, checked.tErrors, { idMap: outcome.idMap ?? {} });
}

export async function saveSearchSetting(isIndexable: boolean): Promise<ActionResult<null>> {
  const checked = await guard();
  if (checked.failure) return checked.failure;
  if (typeof isIndexable !== 'boolean')
    return fail('VALIDATION_FAILED', checked.tErrors('VALIDATION_FAILED'));
  return outcomeToResult(
    await saveSearchSettingDb(checked.viewer.id, isIndexable),
    checked.tErrors,
    null,
  );
}

// 프로필 사진 바꾸기·지우기. 파일은 업로드 파이프라인(/api/uploads/*)이 이미 검증해 두었고, 여기서는 내 경로인지 확인하고 연결만 한다.
// 이전 사진 파일은 지운다 (실패해도 넘어가고 남은 파일은 정리 작업이 치운다).
export async function saveAvatar(
  path: string | null,
): Promise<ActionResult<{ avatarUrl: string | null }>> {
  const checked = await guard();
  if (checked.failure) return checked.failure;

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
