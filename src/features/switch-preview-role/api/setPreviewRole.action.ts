'use server';

import { cookies } from 'next/headers';

import { PREVIEW_ROLE_COOKIE, PREVIEW_ROLES, type PreviewRole } from '@/entities/viewer';

// 퍼블리싱 확인용: 헤더·메뉴를 역할별로 바꿔 본다. 로그인(3단계)을 붙이면 슬라이스째 지운다.
export async function setPreviewRole(role: PreviewRole) {
  if (!PREVIEW_ROLES.includes(role)) return;
  (await cookies()).set(PREVIEW_ROLE_COOKIE, role, { path: '/', sameSite: 'lax' });
}
