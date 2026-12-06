'use server';

import { cookies } from 'next/headers';
import { getLocale, getTranslations } from 'next-intl/server';

import { PREVIEW_ROLE_COOKIE } from '@/entities/viewer';

import { redirect, type Locale } from '@/shared/i18n';
import { fail, type ActionResult } from '@/shared/lib';

import { checkCredentials } from '../model/mockAccounts';
import { safeNextPath, validateLogin, type LoginInput } from '../model/validate';

// 이메일 로그인 (API 3-1 signInWithEmail). 가입된 이메일인지, 비밀번호가 맞는지를 따로 알려 준다 (수현 결정, 2026-12-06).
// 이메일로 가입 여부를 알아낼 수 있는 대신 한도(IP 당 분당 5회, policy/reports-and-sanctions 이용 한도)로 막는다. 정지된 계정도 로그인은 되고 쓰기만 막힌다.
// 목업이라 mockAccounts 로 확인하고, 맞으면 미리보기 역할 쿠키를 심는다.
// TODO(3단계): Supabase Auth signInWithPassword + 한도 + 세션 쿠키 (미리보기 쿠키는 지운다).
export async function logInWithEmail(
  input: LoginInput,
  next: string | undefined,
): Promise<ActionResult<null>> {
  const [tErrors, t, locale] = await Promise.all([
    getTranslations('errors'),
    getTranslations('login.errors'),
    getLocale(),
  ]);

  const issues = validateLogin(input);
  if (Object.keys(issues).length > 0) {
    const fieldErrors = Object.fromEntries(
      Object.entries(issues).map(([field, issue]) => [field, t(issue.code)]),
    );
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), fieldErrors);
  }

  const check = checkCredentials(input.email, input.password);
  if (!check.ok) {
    return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'), {
      [check.field]: t(check.field === 'email' ? 'unknownEmail' : 'wrongPassword'),
    });
  }
  (await cookies()).set(PREVIEW_ROLE_COOKIE, check.role, { path: '/' });
  redirect({ href: safeNextPath(next), locale: locale as Locale });
  return fail('INTERNAL', tErrors('INTERNAL'));
}
