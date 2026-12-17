import 'server-only';

import { getTranslations } from 'next-intl/server';

import { createSupabasePublicClient } from '@/shared/api/supabase/public';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { getAvatarUrl } from '@/shared/api/uploads/avatar';

import { INDUSTRY_KEYS } from '../model/industries';
import type { OrgManager, OrgProfile } from '../model/types';

const ORG_SELECT =
  'id, slug, name, logo_path, cover_path, verification_status, verified_domain, industry, country, country_text, website, description, created_at';

function isIndustryKey(value: string): value is (typeof INDUSTRY_KEYS)[number] {
  return (INDUSTRY_KEYS as readonly string[]).includes(value);
}

// 로그인 세션으로 읽는다. 브랜드 기본 정보는 누구나 보지만, 멤버 목록·연결 요청 수는 RLS 때문에 그 브랜드 멤버에게만 온다.
// TODO(5단계 후반): 비로그인에게도 담당 매니저·선정 인원 같은 공개 수치가 보이도록 서버 함수(security definer)로 낸다.
async function readOrganization(
  filter: { id: string } | { slug: string },
): Promise<OrgProfile | null> {
  const supabase = await createSupabaseServerClient();
  const base = supabase.from('organizations').select(ORG_SELECT);
  const { data: org } = await (
    'id' in filter ? base.eq('id', filter.id) : base.eq('slug', filter.slug)
  ).maybeSingle();
  if (!org) return null;

  const [members, tIndustry] = await Promise.all([
    supabase
      .from('org_members')
      .select(
        'role, status, invited_by, profiles!org_members_profile_id_fkey(id, display_name, manager_profiles(agency_name))',
      )
      .eq('org_id', org.id),
    getTranslations('onboarding.industries'),
  ]);

  const rows = members.data ?? [];
  const managers: OrgManager[] = rows
    .filter((row) => row.status === 'active' && row.role === 'manager')
    .map((row) => ({
      id: row.profiles.id,
      name: row.profiles.display_name ?? '',
      agencyName: row.profiles.manager_profiles?.agency_name ?? null,
      connectedVia: row.invited_by ? 'invite' : 'request',
    }));

  const industry = org.industry ?? '';
  return {
    id: org.id,
    slug: org.slug,
    name: org.name,
    logoUrl: getAvatarUrl(org.logo_path),
    coverUrl: getAvatarUrl(org.cover_path),
    verification: {
      isVerified: org.verification_status === 'verified',
      domain: org.verified_domain,
    },
    industry: isIndustryKey(industry) ? tIndustry(industry) : industry,
    industryKey: isIndustryKey(industry) ? industry : undefined,
    country: org.country ?? 'KR',
    countryText: org.country_text,
    website: org.website,
    description: org.description ?? '',
    stats: { totalSelected: 0, avgResponseDays: null, joinedMonth: org.created_at.slice(0, 7) },
    managers,
    pendingRequestCount: rows.filter((row) => row.status === 'requested').length,
  };
}

export const readOrganizationBySlug = (slug: string) => readOrganization({ slug });
export const readOrganizationById = (id: string) => readOrganization({ id });

// 검색엔진용 기본 정보. 쿠키를 읽지 않아서 generateMetadata 에서 쓸 수 있다.
export async function readOrganizationMeta(slug: string) {
  const { data } = await createSupabasePublicClient()
    .from('organizations')
    .select('name, description')
    .eq('slug', slug)
    .maybeSingle();
  return data ? { name: data.name, description: data.description ?? '' } : null;
}
