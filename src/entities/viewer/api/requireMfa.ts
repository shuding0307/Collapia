import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { COMPANY_MFA_ENABLED } from '@/shared/config/features';
import { redirect, type Locale } from '@/shared/i18n';
import { isUuid } from '@/shared/lib';

import type { Viewer } from '../model/types';

// MFA(TOTP)를 마친 세션(aal2)이 아니면 인증 화면으로 보낸다 (SECURITY 2장).
//  · 인증 앱을 이미 등록했으면 6자리 숫자를 묻는 /login/mfa, 아직이면 등록하는 /me/security. 끝나면 path 로 돌아온다.
//  · 관리자는 DB(`is_admin`)도 aal2 를 요구하므로 이 가드를 건너뛰어도 데이터는 안 열린다. 회사 owner 화면은 이 가드가 지킨다.
//  · 미리보기 역할(가짜 계정)은 세션이 없어서 건너뛴다.
export async function requireMfa(viewer: Viewer | null, path: string, locale: Locale) {
  if (!viewer || !isUuid(viewer.id)) return;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (data?.currentLevel === 'aal2') return;
  const target = data?.nextLevel === 'aal2' ? '/login/mfa' : '/me/security';
  redirect({ href: `${target}?next=${encodeURIComponent(path)}`, locale });
}

// 회사 owner 화면용 가드: 회사 MFA 를 끈 동안(`COMPANY_MFA_ENABLED`)은 건너뛴다. 관리자 화면은 `requireMfa` 를 그대로 쓴다.
export async function requireOwnerMfa(viewer: Viewer | null, path: string, locale: Locale) {
  if (!COMPANY_MFA_ENABLED) return;
  await requireMfa(viewer, path, locale);
}

// 회사 owner(브랜드 소유자) 인가
export function isBrandOwner(viewer: Viewer | null) {
  return viewer?.orgs.some((org) => org.role === 'owner') ?? false;
}
