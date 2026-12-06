import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, toMinorUnits, type ErrorCode } from '@/shared/lib';

import { classifyPortfolioUrl } from '../model/links';
import {
  LIMITS,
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

// 실제 로그인 계정의 프로필 저장 (RLS 가 본인 행만 허용한다). 섹션마다 따로 저장한다.
// TODO(5단계): 여러 테이블에 걸친 저장은 RPC 로 묶어 중간에 실패해도 반쯤 저장되지 않게 한다 (dev-plan 1-3). 지금은 순서대로 쓰고 실패하면 거기서 멈춘다.

type DbError = { code?: string; message: string };

export interface SaveOutcome {
  issues?: Issues;
  error?: ErrorCode;
  /** 새로 만든 행의 임시 id → 실제 id */
  idMap?: Record<string, string>;
}

function toErrorCode(error: DbError): ErrorCode {
  return (ERROR_CODES as readonly string[]).includes(error.message)
    ? (error.message as ErrorCode)
    : 'INTERNAL';
}

interface SyncOps<T extends { id: string }> {
  existingIds: string[];
  remove: (ids: string[]) => Promise<DbError | null>;
  update: (item: T, order: number) => Promise<DbError | null>;
  insert: (item: T, order: number) => Promise<{ id: string | null; error: DbError | null }>;
}

// 화면에 남은 목록에 맞춰 지우고(없어진 것), 고치고(있던 것), 만든다(새 것). 개수 한도를 넘지 않도록 지우기부터 한다.
async function syncItems<T extends { id: string }>(
  items: T[],
  ops: SyncOps<T>,
): Promise<{ idMap: Record<string, string>; error: DbError | null }> {
  const keep = new Set(items.map((item) => item.id));
  const stale = ops.existingIds.filter((id) => !keep.has(id));
  if (stale.length > 0) {
    const error = await ops.remove(stale);
    if (error) return { idMap: {}, error };
  }
  const existing = new Set(ops.existingIds);
  const idMap: Record<string, string> = {};
  for (const [order, item] of items.entries()) {
    if (existing.has(item.id)) {
      const error = await ops.update(item, order);
      if (error) return { idMap, error };
    } else {
      const created = await ops.insert(item, order);
      if (created.error || !created.id) {
        return { idMap, error: created.error ?? { message: 'insert returned no id' } };
      }
      idMap[item.id] = created.id;
    }
  }
  return { idMap, error: null };
}

export async function saveBasicInfoDb(userId: string, input: BasicInfoInput): Promise<SaveOutcome> {
  const supabase = await createSupabaseServerClient();
  const { data: current } = await supabase
    .from('creator_profiles')
    .select('handle, handle_changed_at')
    .eq('profile_id', userId)
    .maybeSingle();
  if (!current) return { error: 'FORBIDDEN' };

  const issues = validateBasicInfo(input, {
    currentHandle: current.handle,
    handleChangedAt: current.handle_changed_at,
    now: Date.now(),
  });
  if (Object.keys(issues).length > 0) return { issues };

  const rateText = input.rateAmount.trim();
  const rate = rateText === '' ? null : toMinorUnits(Number(rateText), input.currency);
  const { error: profileError } = await supabase
    .from('creator_profiles')
    .update({
      headline: input.headline.trim() || null,
      bio: input.bio.trim() || null,
      face_visibility: input.faceVisibility,
      rate_amount: rate,
      currency: rate === null ? null : input.currency,
      categories: input.categories,
      ...(input.handle !== current.handle ? { handle: input.handle } : {}),
    })
    .eq('profile_id', userId);
  if (profileError) {
    if (profileError.code === '23505') return { issues: { handle: { code: 'handleTaken' } } };
    if (profileError.message === 'RATE_LIMITED') {
      return {
        issues: { handle: { code: 'handleLocked', params: { days: LIMITS.handleLockDays } } },
      };
    }
    return { error: toErrorCode(profileError) };
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      display_name: input.displayName.trim(),
      country: input.country,
      languages: input.languages,
    })
    .eq('id', userId);
  return error ? { error: toErrorCode(error) } : {};
}

export async function saveSocialAccountsDb(
  userId: string,
  accounts: SocialAccountInput[],
): Promise<SaveOutcome> {
  const issues = validateSocialAccounts(accounts);
  if (Object.keys(issues).length > 0) return { issues };

  const supabase = await createSupabaseServerClient();
  const { data: rows } = await supabase
    .from('social_accounts')
    .select('id')
    .eq('creator_id', userId);
  const fields = (account: SocialAccountInput, order: number) => ({
    platform: account.platform,
    url: account.url.trim(),
    label: account.label.trim() || null,
    description: account.description.trim() || null,
    sort_order: order,
  });

  const { idMap, error } = await syncItems(accounts, {
    existingIds: (rows ?? []).map((row) => row.id),
    remove: async (ids) =>
      (await supabase.from('social_accounts').delete().in('id', ids).eq('creator_id', userId))
        .error,
    update: async (account, order) =>
      (
        await supabase
          .from('social_accounts')
          .update(fields(account, order))
          .eq('id', account.id)
          .eq('creator_id', userId)
      ).error,
    insert: async (account, order) => {
      const { data, error: insertError } = await supabase
        .from('social_accounts')
        .insert({ creator_id: userId, ...fields(account, order) })
        .select('id')
        .single();
      return { id: data?.id ?? null, error: insertError };
    },
  });
  if (error) return { error: toErrorCode(error) };

  // 크리에이터 찾기의 플랫폼 필터는 등록한 계정의 플랫폼으로 정한다.
  const platforms = [...new Set(accounts.map((account) => account.platform))];
  const { error: platformError } = await supabase
    .from('creator_profiles')
    .update({ platforms })
    .eq('profile_id', userId);
  return platformError ? { error: toErrorCode(platformError) } : { idMap };
}

export async function saveExperiencesDb(
  userId: string,
  experiences: ExperienceInput[],
): Promise<SaveOutcome> {
  const supabase = await createSupabaseServerClient();
  const [accountRows, experienceRows] = await Promise.all([
    supabase.from('social_accounts').select('id').eq('creator_id', userId),
    supabase.from('creator_experiences').select('id').eq('creator_id', userId),
  ]);

  const issues = validateExperiences(
    experiences,
    (accountRows.data ?? []).map((row) => row.id),
  );
  // 아직 저장하지 않은 새 SNS 계정은 먼저 저장해야 경험에 연결할 수 있다.
  experiences.forEach((experience, index) => {
    if (experience.socialAccountIds.some((id) => id.startsWith('new-'))) {
      issues[`experiences.${index}.socialAccountIds`] = { code: 'unsavedAccount' };
    }
  });
  if (Object.keys(issues).length > 0) return { issues };

  const fields = (experience: ExperienceInput, order: number) => ({
    company_name: experience.companyName.trim(),
    project_name: experience.projectName.trim() || null,
    start_month: `${experience.startMonth}-01`,
    end_month: experience.isCurrent ? null : `${experience.endMonth}-01`,
    is_current: experience.isCurrent,
    description: experience.description.trim() || null,
    sort_order: order,
  });

  const { idMap, error } = await syncItems(experiences, {
    existingIds: (experienceRows.data ?? []).map((row) => row.id),
    remove: async (ids) =>
      (await supabase.from('creator_experiences').delete().in('id', ids).eq('creator_id', userId))
        .error,
    update: async (experience, order) =>
      (
        await supabase
          .from('creator_experiences')
          .update(fields(experience, order))
          .eq('id', experience.id)
          .eq('creator_id', userId)
      ).error,
    insert: async (experience, order) => {
      const { data, error: insertError } = await supabase
        .from('creator_experiences')
        .insert({ creator_id: userId, ...fields(experience, order) })
        .select('id')
        .single();
      return { id: data?.id ?? null, error: insertError };
    },
  });
  if (error) return { error: toErrorCode(error) };

  // 경험마다 연결한 SNS 계정을 통째로 다시 쓴다.
  const finalIds = experiences.map((experience) => idMap[experience.id] ?? experience.id);
  if (finalIds.length === 0) return { idMap };
  const { error: clearError } = await supabase
    .from('experience_social_accounts')
    .delete()
    .in('experience_id', finalIds);
  if (clearError) return { error: toErrorCode(clearError) };
  const links = experiences.flatMap((experience, index) =>
    [...new Set(experience.socialAccountIds)].map((accountId) => ({
      experience_id: finalIds[index] ?? '',
      social_account_id: accountId,
    })),
  );
  if (links.length > 0) {
    const { error: linkError } = await supabase.from('experience_social_accounts').insert(links);
    if (linkError) return { error: toErrorCode(linkError) };
  }
  return { idMap };
}

export async function savePortfolioDb(
  userId: string,
  items: PortfolioLinkInput[],
): Promise<SaveOutcome> {
  const issues = validatePortfolioLinks(items);
  if (Object.keys(issues).length > 0) return { issues };

  const supabase = await createSupabaseServerClient();
  const { data: rows } = await supabase
    .from('portfolio_items')
    .select('id')
    .eq('creator_id', userId);
  const fields = (item: PortfolioLinkInput, order: number) => {
    const kind = classifyPortfolioUrl(item.url);
    return {
      external_url: item.url.trim(),
      title: item.title.trim() || null,
      platform: kind === null || kind === 'drive' ? null : kind,
      sort_order: order,
    };
  };

  const { idMap, error } = await syncItems(items, {
    existingIds: (rows ?? []).map((row) => row.id),
    remove: async (ids) =>
      (await supabase.from('portfolio_items').delete().in('id', ids).eq('creator_id', userId))
        .error,
    update: async (item, order) =>
      (
        await supabase
          .from('portfolio_items')
          .update(fields(item, order))
          .eq('id', item.id)
          .eq('creator_id', userId)
      ).error,
    insert: async (item, order) => {
      const { data, error: insertError } = await supabase
        .from('portfolio_items')
        .insert({ creator_id: userId, ...fields(item, order) })
        .select('id')
        .single();
      return { id: data?.id ?? null, error: insertError };
    },
  });
  return error ? { error: toErrorCode(error) } : { idMap };
}

export async function saveSearchSettingDb(
  userId: string,
  isIndexable: boolean,
): Promise<SaveOutcome> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('creator_profiles')
    .update({ search_indexable: isIndexable })
    .eq('profile_id', userId);
  return error ? { error: toErrorCode(error) } : {};
}
