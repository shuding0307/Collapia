import 'server-only';

import { cookies } from 'next/headers';

import { PREVIEW_ROLE_COOKIE } from '../config/preview';
import type { Viewer, ViewerRole } from '../model/types';

// TODO(3단계 가입·로그인): Supabase 세션으로 바꾼다. 지금은 화면 퍼블리싱용 목업이다.
const MOCK_VIEWERS: Record<ViewerRole, Viewer> = {
  creator: {
    id: 'c-1',
    name: '김하늘',
    role: 'creator',
    profileHref: '/creators/haneul',
    orgs: [],
  },
  company: {
    id: 'o-1',
    name: '핏플랜',
    role: 'company',
    profileHref: '/brands/fitplan',
    orgs: [{ slug: 'fitplan', role: 'owner' }],
  },
  manager: {
    id: 'm-1',
    name: '박지훈',
    role: 'manager',
    profileHref: '/managers/m-1',
    orgs: [
      { slug: 'fitplan', role: 'manager' },
      { slug: 'glowlab', role: 'manager' },
      { slug: 'mosaic', role: 'manager' },
    ],
  },
  admin: { id: 'a-1', name: '운영팀', role: 'admin', profileHref: null, orgs: [] },
};

function isViewerRole(value: string | undefined): value is ViewerRole {
  return value === 'creator' || value === 'company' || value === 'manager' || value === 'admin';
}

/** 로그인한 사용자. 비로그인이면 null. 쿠키를 읽으므로 반드시 <Suspense> 안에서 부른다. */
export async function getViewer(): Promise<Viewer | null> {
  const role = (await cookies()).get(PREVIEW_ROLE_COOKIE)?.value ?? 'creator';
  return isViewerRole(role) ? MOCK_VIEWERS[role] : null;
}
