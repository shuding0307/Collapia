import 'server-only';

import { createSupabasePublicClient } from '@/shared/api/supabase/public';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { getAvatarUrl } from '@/shared/api/uploads/avatar';
import type { CurrencyCode } from '@/shared/lib';

import {
  CREATOR_CATEGORIES,
  type CreatorCategory,
  type CreatorProfile,
  type Experience,
} from '../model/types';

const PROFILE_SELECT =
  'profile_id, handle, handle_changed_at, headline, bio, face_visibility, rate_amount, currency, categories, search_indexable, profiles!creator_profiles_profile_id_fkey!inner(display_name, avatar_path, country, languages)';

function isCategory(value: string): value is CreatorCategory {
  return (CREATOR_CATEGORIES as readonly string[]).includes(value);
}

// 로그인 세션으로 읽는다 (RLS 가 보는 사람에 따라 계정·포트폴리오·경험 행을 걸러 준다).
// 기본 정보는 누구나, 전체 정보는 본인·인증된 회사·관리자만 볼 수 있어서 못 보는 사람에게는 빈 목록이 온다.
async function readCreatorProfile(
  filter: { profileId: string } | { handle: string },
): Promise<CreatorProfile | null> {
  const supabase = await createSupabaseServerClient();
  const base = supabase.from('creator_profiles').select(PROFILE_SELECT);
  const { data: row } = await (
    'profileId' in filter
      ? base.eq('profile_id', filter.profileId)
      : base.eq('handle', filter.handle)
  ).maybeSingle();
  if (!row) return null;

  const id = row.profile_id;
  const [accounts, portfolio, experiences] = await Promise.all([
    supabase
      .from('social_accounts')
      .select('id, platform, url, label, description')
      .eq('creator_id', id)
      .order('sort_order')
      .order('created_at'),
    supabase
      .from('portfolio_items')
      .select('id, title, platform, external_url')
      .eq('creator_id', id)
      .order('sort_order')
      .order('created_at'),
    supabase
      .from('creator_experiences')
      .select(
        'id, company_name, project_name, start_month, end_month, is_current, description, experience_social_accounts(social_account_id)',
      )
      .eq('creator_id', id)
      .order('sort_order')
      .order('created_at'),
  ]);

  const toMonth = (value: string) => value.slice(0, 7);
  return {
    handle: row.handle,
    handleChangedAt: row.handle_changed_at,
    displayName: row.profiles.display_name ?? '',
    avatarUrl: getAvatarUrl(row.profiles.avatar_path),
    headline: row.headline ?? '',
    bio: row.bio ?? '',
    country: row.profiles.country ?? 'KR',
    languages: row.profiles.languages,
    faceVisibility: row.face_visibility,
    rate:
      row.rate_amount !== null && row.currency !== null
        ? { amount: row.rate_amount, currency: row.currency as CurrencyCode }
        : null,
    categories: row.categories.filter(isCategory),
    searchIndexable: row.search_indexable,
    socialAccounts: (accounts.data ?? []).map((account) => ({
      id: account.id,
      platform: account.platform,
      url: account.url,
      label: account.label ?? '',
      description: account.description ?? '',
    })),
    experiences: (experiences.data ?? []).map((experience): Experience => ({
      id: experience.id,
      companyName: experience.company_name,
      projectName: experience.project_name ?? '',
      startMonth: toMonth(experience.start_month),
      endMonth: experience.end_month ? toMonth(experience.end_month) : null,
      isCurrent: experience.is_current,
      description: experience.description ?? '',
      socialAccountIds: experience.experience_social_accounts.map((link) => link.social_account_id),
    })),
    portfolio: (portfolio.data ?? []).flatMap((item) =>
      item.external_url
        ? [
            {
              id: item.id,
              title: item.title ?? '',
              platform: item.platform,
              url: item.external_url,
            },
          ]
        : [],
    ),
  };
}

export const readCreatorProfileById = (profileId: string) => readCreatorProfile({ profileId });

// 남의 프로필을 열기 전에 open_creator_profile 로 열람 한도를 세고 기록한다 (policy/crawling.md 크리에이터 열람 한도).
// 인증된 회사·매니저가 지원·채팅 관계 없는 크리에이터를 열 때만 세고, 오늘 한도에 도달했으면 전체 정보가 안 읽혀서 viewLimited 를 붙인다.
export async function readCreatorProfileByHandle(handle: string): Promise<CreatorProfile | null> {
  const supabase = await createSupabaseServerClient();
  const { data: status } = await supabase.rpc('open_creator_profile', { p_handle: handle });
  const profile = await readCreatorProfile({ handle });
  return profile && status === 'limited' ? { ...profile, viewLimited: true } : profile;
}

// 검색엔진용 기본 정보. 쿠키를 읽지 않는 익명 클라이언트라 generateMetadata 에서 쓸 수 있다 (공개 프로필만).
export async function readCreatorMeta(handle: string) {
  const supabase = createSupabasePublicClient();
  const { data } = await supabase
    .from('creator_profiles')
    .select(
      'headline, search_indexable, profiles!creator_profiles_profile_id_fkey!inner(display_name)',
    )
    .eq('handle', handle)
    .maybeSingle();
  if (!data) return null;
  return {
    displayName: data.profiles.display_name ?? '',
    headline: data.headline ?? '',
    searchIndexable: data.search_indexable,
  };
}
