'use server';

import { getLocale, getTranslations } from 'next-intl/server';

import { hasMockAccount } from '@/entities/viewer';
import { redirect, type Locale } from '@/shared/i18n';
import { fail, ok, type ActionResult } from '@/shared/lib';

import { validateEmail, validateNewPassword, type Issues } from '../model/validate';

async function toFieldErrors(issues: Issues) {
  const [tErrors, t] = await Promise.all([
    getTranslations('errors'),
    getTranslations('resetPassword.errors'),
  ]);
  const fieldErrors = Object.fromEntries(
    Object.entries(issues).map(([field, issue]) => [field, t(issue.code, issue.params)]),
  );
  return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), fieldErrors);
}

// 비밀번호 재설정 메일 보내기 (API 3-1 requestPasswordReset). 로그인과 같이 가입된 이메일인지 알려 준다 (수현 결정, 2026-12-06).
// 한도는 IP 당 분당 5회 + 봇 차단(Turnstile). 메일은 Resend(SMTP 로 연결한 Supabase Auth)가 보낸다. 목업이라 보내지 않는다.
// TODO(3단계): supabase.auth.resetPasswordForEmail + 한도 + Turnstile.
export async function requestPasswordReset(email: string): Promise<ActionResult<null>> {
  const issues = validateEmail(email);
  if (Object.keys(issues).length > 0) return toFieldErrors(issues);
  if (!hasMockAccount(email)) {
    const [tErrors, t] = await Promise.all([
      getTranslations('errors'),
      getTranslations('resetPassword.errors'),
    ]);
    return fail('NOT_FOUND', tErrors('NOT_FOUND'), { email: t('unknownEmail') });
  }
  return ok(null);
}

// 새 비밀번호 저장 (API 3-1 updatePassword). 메일 링크로 들어온 사람만 할 수 있고, 저장하면 기존 세션을 모두 로그아웃하고 알림 메일을 보낸다.
// 목업이라 저장하지 않고 로그인 화면으로 보낸다.
// TODO(3단계): supabase.auth.updateUser({ password }) + 기존 세션 폐기 + account.security 알림 메일.
export async function updatePassword(
  password: string,
  passwordConfirm: string,
): Promise<ActionResult<null>> {
  const issues = validateNewPassword(password, passwordConfirm);
  if (Object.keys(issues).length > 0) return toFieldErrors(issues);
  const [tErrors, locale] = await Promise.all([getTranslations('errors'), getLocale()]);
  redirect({ href: '/login?reset=1', locale: locale as Locale });
  return fail('INTERNAL', tErrors('INTERNAL'));
}
