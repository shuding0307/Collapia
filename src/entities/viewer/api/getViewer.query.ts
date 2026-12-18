import 'server-only';

import { cache } from 'react';
import { cookies } from 'next/headers';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { getAvatarUrl } from '@/shared/api/uploads/avatar';
import { IS_PREVIEW_ROLE_ENABLED, PREVIEW_ROLE_COOKIE } from '@/shared/config/preview-role';

import type { Viewer, ViewerRole } from '../model/types';

// 로컬·Preview 에서만 쓰는 미리보기 역할 (로그인 세션이 없을 때). 4~9단계에서 화면을 실데이터로 바꾸면서 지운다.
// Vercel 운영(main)에서는 이 우회가 없다: 세션이 없으면 비로그인이다.
const MOCK_VIEWERS: Record<ViewerRole, Viewer> = {
  creator: {
    id: 'c-1',
    name: '김하늘',
    role: 'creator',
    profileHref: '/creators/haneul',
    avatarUrl: null,
    orgs: [],
  },
  company: {
    id: 'o-1',
    name: '핏플랜',
    role: 'company',
    profileHref: '/brands/fitplan',
    avatarUrl: null,
    orgs: [{ slug: 'fitplan', role: 'owner' }],
  },
  manager: {
    id: 'm-1',
    name: '박지훈',
    role: 'manager',
    profileHref: '/managers/m-1',
    avatarUrl: null,
    orgs: [
      { slug: 'fitplan', role: 'manager' },
      { slug: 'glowlab', role: 'manager' },
      { slug: 'mosaic', role: 'manager' },
    ],
  },
  admin: { id: 'a-1', name: '운영팀', role: 'admin', profileHref: null, avatarUrl: null, orgs: [] },
};

function isViewerRole(value: string | undefined): value is ViewerRole {
  return value === 'creator' || value === 'company' || value === 'manager' || value === 'admin';
}

export interface AuthUser {
  id: string;
  email: string | null;
}

// 로그인한 계정 (온보딩 전이어도 값이 있다). JWT 서명을 확인하는 getClaims 를 쓰고, 세션 갱신은 proxy 가 맡는다.
export const getAuthUser = cache(async (): Promise<AuthUser | null> => {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { id: claims.sub, email: typeof claims.email === 'string' ? claims.email : null };
});

// 온보딩을 마친 로그인 사용자의 역할·프로필 주소·소속 브랜드. 온보딩 전이면 null.
async function readSessionViewer(user: AuthUser): Promise<Viewer | null> {
  const supabase = await createSupabaseServerClient();
  const [profile, admin, creator, memberships] = await Promise.all([
    supabase
      .from('profiles')
      .select('account_type, display_name, avatar_path, onboarded_at')
      .eq('id', user.id)
      .maybeSingle(),
    supabase.from('admins').select('profile_id').eq('profile_id', user.id).maybeSingle(),
    supabase.from('creator_profiles').select('handle').eq('profile_id', user.id).maybeSingle(),
    supabase
      .from('org_members')
      .select('role, organizations(slug)')
      .eq('profile_id', user.id)
      .eq('status', 'active'),
  ]);

  const isAdmin = admin.data !== null;
  const accountType = profile.data?.account_type ?? null;
  if (!profile.data?.onboarded_at && !isAdmin) return null;
  const role: ViewerRole | null = isAdmin ? 'admin' : accountType;
  if (!role) return null;

  const orgs = (memberships.data ?? []).flatMap((row) => {
    const slug = row.organizations?.slug;
    return slug ? [{ slug, role: row.role }] : [];
  });
  const profileHref =
    role === 'creator' && creator.data
      ? `/creators/${creator.data.handle}`
      : role === 'company' && orgs[0]
        ? `/brands/${orgs[0].slug}`
        : role === 'manager'
          ? `/managers/${user.id}`
          : null;

  return {
    id: user.id,
    name: profile.data?.display_name ?? user.email ?? '',
    role,
    profileHref,
    avatarUrl: getAvatarUrl(profile.data?.avatar_path),
    orgs,
  };
}

/** 로그인한 사용자. 비로그인이거나 온보딩 전이면 null. 쿠키를 읽으므로 반드시 <Suspense> 안에서 부른다. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const user = await getAuthUser();
  if (user) return readSessionViewer(user);

  if (!IS_PREVIEW_ROLE_ENABLED) return null;
  const role = (await cookies()).get(PREVIEW_ROLE_COOKIE)?.value ?? 'creator';
  return isViewerRole(role) ? MOCK_VIEWERS[role] : null;
});
