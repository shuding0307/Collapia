import 'server-only';

import { getTranslations } from 'next-intl/server';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';

import type { BrandLinks, BrandSearchResult } from '../model/brandLinks';
import type {
  ConnectedManager,
  ManagerRequest,
  OrgConnections,
  SentInvite,
} from '../model/connections';

const day = (iso: string) => iso.slice(0, 10);

// 내가 받은 브랜드 초대와 내가 보낸 연결 요청 (로그인 세션 + RLS: 내 초대·내 멤버 행만 보인다).
// 요청 id 는 브랜드 id 다 (org_members 의 키가 브랜드 + 나). 수락된 요청은 담당 브랜드로 옮겨지고 거절된 요청은 행이 지워져서 "보냄(pending)"만 나온다.
// TODO(5단계 후반): 거절 기록과 다시 요청 대기(7일)는 테이블 컬럼이 필요하다.
export async function readMyBrandLinks(userId: string): Promise<BrandLinks> {
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  const email = auth.user?.email?.toLowerCase() ?? '';
  const now = new Date().toISOString();

  const [invites, requests] = await Promise.all([
    supabase
      .from('org_invites')
      .select(
        'id, created_at, expires_at, organizations(id, name, verification_status), profiles!org_invites_invited_by_fkey(display_name)',
      )
      .eq('status', 'pending')
      .gt('expires_at', now)
      .or(`profile_id.eq.${userId},email.ilike.${email.replace(/[,()]/g, '')}`)
      .order('created_at', { ascending: false }),
    supabase
      .from('org_members')
      .select('org_id, created_at, organizations(id, name, verification_status)')
      .eq('profile_id', userId)
      .eq('status', 'requested')
      .order('created_at', { ascending: false }),
  ]);

  return {
    invites: (invites.data ?? []).map((row) => ({
      id: row.id,
      orgId: row.organizations.id,
      orgName: row.organizations.name,
      isVerified: row.organizations.verification_status === 'verified',
      invitedBy: row.profiles?.display_name ?? '',
      receivedOn: day(row.created_at),
      expiresOn: day(row.expires_at),
    })),
    requests: (requests.data ?? []).map((row) => ({
      id: row.org_id,
      orgId: row.organizations.id,
      orgName: row.organizations.name,
      isVerified: row.organizations.verification_status === 'verified',
      requestedOn: day(row.created_at),
      status: 'pending' as const,
      resolvedOn: null,
    })),
  };
}

// 한 브랜드의 연결 요청·보낸 초대·담당 매니저 (그 브랜드 멤버·owner·admin 에게만 보인다 — RLS).
export async function readOrgConnections(orgId: string): Promise<OrgConnections> {
  const supabase = await createSupabaseServerClient();
  const now = Date.now();
  const [members, invites, jobs] = await Promise.all([
    supabase
      .from('org_members')
      .select(
        'profile_id, role, status, accepted_at, created_at, profiles!org_members_profile_id_fkey(display_name, manager_profiles(agency_name, manager_type))',
      )
      .eq('org_id', orgId)
      .order('created_at'),
    supabase
      .from('org_invites')
      .select('id, email, created_at, expires_at, status, role_title')
      .eq('org_id', orgId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false }),
    supabase.from('jobs').select('posted_by').eq('org_id', orgId).eq('status', 'open'),
  ]);

  const openByPoster = new Map<string, number>();
  for (const job of jobs.data ?? []) {
    openByPoster.set(job.posted_by, (openByPoster.get(job.posted_by) ?? 0) + 1);
  }
  const rows = members.data ?? [];

  const requests: ManagerRequest[] = rows
    .filter((row) => row.status === 'requested')
    .map((row) => ({
      id: row.profile_id,
      managerId: row.profile_id,
      name: row.profiles.display_name ?? '',
      kind: row.profiles.manager_profiles?.manager_type ?? 'individual',
      agencyName: row.profiles.manager_profiles?.agency_name ?? null,
      requestedOn: day(row.created_at),
    }));
  const managers: ConnectedManager[] = rows
    .filter((row) => row.status === 'active' && row.role === 'manager')
    .map((row) => ({
      id: row.profile_id,
      name: row.profiles.display_name ?? '',
      agencyName: row.profiles.manager_profiles?.agency_name ?? null,
      openJobCount: openByPoster.get(row.profile_id) ?? 0,
      since: day(row.accepted_at ?? row.created_at),
    }));
  const sentInvites: SentInvite[] = (invites.data ?? []).map((row) => ({
    id: row.id,
    to: row.email,
    sentOn: day(row.created_at),
    expiresOn: day(row.expires_at),
    status: new Date(row.expires_at).getTime() > now ? 'pending' : 'expired',
    roleTitle: row.role_title,
  }));
  return { requests, invites: sentInvites, managers };
}

// 브랜드 이름으로 검색 (연결 요청할 브랜드 찾기). 브랜드는 누구나 볼 수 있다.
export async function readBrandsByName(
  query: string,
  connectedSlugs: string[],
): Promise<BrandSearchResult[]> {
  const text = query.replace(/[%_,()]/g, ' ').trim();
  if (text === '') return [];
  const supabase = await createSupabaseServerClient();
  const [{ data }, tIndustry] = await Promise.all([
    supabase
      .from('organizations')
      .select('id, slug, name, industry, verified_domain, verification_status')
      .ilike('name', `%${text}%`)
      .limit(8),
    getTranslations('onboarding.industries'),
  ]);
  return (data ?? []).map((org) => {
    const known = [
      'beauty',
      'app',
      'food',
      'fashion',
      'game',
      'education',
      'health',
      'travel',
      'other',
    ];
    const industry = org.industry ?? '';
    return {
      id: org.id,
      name: org.name,
      industry: known.includes(industry) ? tIndustry(industry as 'beauty') : industry,
      domain: org.verified_domain,
      isVerified: org.verification_status === 'verified',
      isConnected: connectedSlugs.includes(org.slug),
    };
  });
}
