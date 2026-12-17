import 'server-only';

import { cookies } from 'next/headers';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { redirect, type Locale } from '@/shared/i18n';
import { isUuid } from '@/shared/lib';

import { MFA_SKIP_COOKIE } from '../config/mfa-skip';
import type { Viewer } from '../model/types';

// MFA(TOTP)를 마친 세션(aal2)이 아니면 인증 화면으로 보낸다 (SECURITY 2장).
//  · 인증 앱을 이미 등록했으면 6자리 숫자를 묻는 /login/mfa, 아직이면 등록하는 /me/security. 끝나면 path 로 돌아온다.
//  · 관리자는 DB(`is_admin`)도 aal2 를 요구하므로 이 가드를 건너뛰어도 데이터는 안 열린다. 회사 owner 화면은 이 가드가 지킨다.
//  · 미리보기 역할(가짜 계정)은 세션이 없어서 건너뛴다.
//  · skippable: 회사 대표는 아직 등록하지 않았다면 "나중에 하기"(쿠키)로 미룰 수 있다. 등록했으면 계속 묻고, 관리자 화면은 켜지 않는다 (2026-12-17).
export async function requireMfa(
  viewer: Viewer | null,
  path: string,
  locale: Locale,
  options: { skippable?: boolean } = {},
) {
  if (!viewer || !isUuid(viewer.id)) return;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (data?.currentLevel === 'aal2') return;
  const isEnrolled = data?.nextLevel === 'aal2';
  if (options.skippable && !isEnrolled && (await cookies()).has(MFA_SKIP_COOKIE)) return;
  const target = isEnrolled ? '/login/mfa' : '/me/security';
  redirect({ href: `${target}?next=${encodeURIComponent(path)}`, locale });
}

// 회사 owner(브랜드 소유자) 인가
export function isBrandOwner(viewer: Viewer | null) {
  return viewer?.orgs.some((org) => org.role === 'owner') ?? false;
}
