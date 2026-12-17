import 'server-only';

import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { getAvatarUrl } from '@/shared/api/uploads/avatar';

import {
  MANAGER_SPECIALTIES,
  type ManagerJob,
  type ManagerProfile,
  type ManagerSpecialty,
} from '../model/types';

function isSpecialty(value: string): value is ManagerSpecialty {
  return (MANAGER_SPECIALTIES as readonly string[]).includes(value);
}

// 누구나 보는 매니저 프로필: 기본 정보와 "연결된" 대행 브랜드만. 쿠키를 읽지 않아서 generateMetadata 에서도 쓴다.
// 멤버 목록은 RLS 로 그 브랜드 멤버에게만 보이므로 연결된 브랜드의 slug 만 service role 로 읽는다 (브랜드 페이지의 담당 매니저와 같은 공개 정보).
// 연결 요청 중인 브랜드와 내 공고는 본인에게만 보여서 readMyManagerExtras 가 따로 읽는다.
export async function readManagerProfile(id: string): Promise<ManagerProfile | null> {
  const supabase = createSupabaseAdminClient();
  const { data: row } = await supabase
    .from('manager_profiles')
    .select(
      'profile_id, agency_name, manager_type, countries, specialties, profiles!inner(display_name, avatar_path, languages, status)',
    )
    .eq('profile_id', id)
    .maybeSingle();
  if (!row || row.profiles.status !== 'active') return null;

  const { data: links } = await supabase
    .from('org_members')
    .select('organizations!inner(slug)')
    .eq('profile_id', id)
    .eq('role', 'manager')
    .eq('status', 'active')
    .order('accepted_at', { ascending: false });

  return {
    id: row.profile_id,
    name: row.profiles.display_name ?? '',
    agencyName: row.agency_name,
    avatarUrl: getAvatarUrl(row.profiles.avatar_path),
    type: row.manager_type,
    countries: row.countries,
    languages: row.profiles.languages,
    specialties: row.specialties.filter(isSpecialty),
    brands: (links ?? []).map((link) => ({
      slug: link.organizations.slug,
      status: 'connected' as const,
    })),
    jobs: [],
  };
}

// 본인에게만 보이는 것: 연결 요청 중인 브랜드와 내 공고(임시저장·게시 중). 로그인 세션(RLS)으로 읽는다.
export async function readMyManagerExtras(
  id: string,
): Promise<{ requested: string[]; jobs: ManagerJob[] }> {
  const supabase = await createSupabaseServerClient();
  const [requested, jobs] = await Promise.all([
    supabase
      .from('org_members')
      .select('organizations!inner(slug)')
      .eq('profile_id', id)
      .eq('role', 'manager')
      .eq('status', 'requested')
      .order('created_at', { ascending: false }),
    supabase
      .from('jobs')
      .select('id, title, status, organizations!inner(name)')
      .eq('posted_by', id)
      .in('status', ['draft', 'open'])
      .order('created_at', { ascending: false })
      .limit(50),
  ]);
  return {
    requested: (requested.data ?? []).map((row) => row.organizations.slug),
    jobs: (jobs.data ?? []).flatMap((job) =>
      job.status === 'draft' || job.status === 'open'
        ? [
            {
              id: job.id,
              title: job.title ?? '',
              orgName: job.organizations.name,
              status: job.status,
            },
          ]
        : [],
    ),
  };
}
