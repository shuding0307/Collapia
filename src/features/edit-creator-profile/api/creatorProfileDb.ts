import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, toMinorUnits, type ErrorCode } from '@/shared/lib';
import type { Json } from '@/shared/types/database';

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

// 실제 로그인 계정의 프로필 저장. 섹션마다 RPC 하나가 한 트랜잭션으로 쓴다 (save_creator_basic_info · save_social_accounts ·
// save_creator_experiences · save_portfolio_items). security invoker 라 RLS 가 본인 행만 허용한다. 실패하면 그 섹션은 아무것도 바뀌지 않는다.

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

// RPC 가 돌려준 { 임시 id: 새 id }
function toIdMap(data: unknown): Record<string, string> {
  return data && typeof data === 'object' ? (data as Record<string, string>) : {};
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
  const { error } = await supabase.rpc('save_creator_basic_info', {
    p_creator: {
      headline: input.headline.trim() || null,
      bio: input.bio.trim() || null,
      face_visibility: input.faceVisibility,
      rate_amount: rate,
      currency: rate === null ? null : input.currency,
      categories: input.categories,
      handle: input.handle,
    },
    p_profile: {
      display_name: input.displayName.trim(),
      country: input.country,
      languages: input.languages,
    },
  });
  if (error) {
    if (error.code === '23505') return { issues: { handle: { code: 'handleTaken' } } };
    if (error.message === 'RATE_LIMITED') {
      return {
        issues: { handle: { code: 'handleLocked', params: { days: LIMITS.handleLockDays } } },
      };
    }
    return { error: toErrorCode(error) };
  }
  return {};
}

export async function saveSocialAccountsDb(
  userId: string,
  accounts: SocialAccountInput[],
): Promise<SaveOutcome> {
  const issues = validateSocialAccounts(accounts);
  if (Object.keys(issues).length > 0) return { issues };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc('save_social_accounts', {
    p_accounts: accounts.map((account) => ({
      id: account.id,
      platform: account.platform,
      url: account.url.trim(),
      label: account.label.trim() || null,
      description: account.description.trim() || null,
    })) as unknown as Json,
  });
  return error ? { error: toErrorCode(error) } : { idMap: toIdMap(data) };
}

export async function saveExperiencesDb(
  userId: string,
  experiences: ExperienceInput[],
): Promise<SaveOutcome> {
  const supabase = await createSupabaseServerClient();
  const accountRows = await supabase.from('social_accounts').select('id').eq('creator_id', userId);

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

  const { data, error } = await supabase.rpc('save_creator_experiences', {
    p_experiences: experiences.map((experience) => ({
      id: experience.id,
      company_name: experience.companyName.trim(),
      project_name: experience.projectName.trim() || null,
      start_month: `${experience.startMonth}-01`,
      end_month: experience.isCurrent ? null : `${experience.endMonth}-01`,
      is_current: experience.isCurrent,
      description: experience.description.trim() || null,
      social_account_ids: [...new Set(experience.socialAccountIds)],
    })) as unknown as Json,
  });
  return error ? { error: toErrorCode(error) } : { idMap: toIdMap(data) };
}

export async function savePortfolioDb(
  userId: string,
  items: PortfolioLinkInput[],
): Promise<SaveOutcome> {
  const issues = validatePortfolioLinks(items);
  if (Object.keys(issues).length > 0) return { issues };

  const supabase = await createSupabaseServerClient();
  // 링크 주소가 바뀐 항목은 RPC 가 지우고 새로 만든다 (주소 칸은 고치는 권한이 없다)
  const { data, error } = await supabase.rpc('save_portfolio_items', {
    p_items: items.map((item) => {
      const kind = classifyPortfolioUrl(item.url);
      return {
        id: item.id,
        external_url: item.url.trim(),
        title: item.title.trim() || null,
        platform: kind === null || kind === 'drive' ? null : kind,
      };
    }) as unknown as Json,
  });
  return error ? { error: toErrorCode(error) } : { idMap: toIdMap(data) };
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
