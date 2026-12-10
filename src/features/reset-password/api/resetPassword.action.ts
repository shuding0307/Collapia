'use server';

import { getLocale, getTranslations } from 'next-intl/server';
import { after } from 'next/server';

import { sendPasswordChangedEmail } from '@/entities/notification/server';

import { allowAuthAttempt } from '@/shared/api/auth-attempt-limit';
import { isEmailRegistered } from '@/shared/api/supabase/email-registered';
import { getRequestOrigin } from '@/shared/api/supabase/request-origin';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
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
// 메일은 Supabase Auth 가 보내고(운영은 Resend SMTP), 링크는 /api/auth/callback 으로 돌아와 세션을 만든 뒤 /reset-password 로 간다.
// 한도는 IP 당 분당 5회(10단계), 봇 차단(Turnstile)은 captchaToken 을 Supabase Auth 가 확인한다. 링크 유효 시간은 Supabase Auth 설정(기본 1시간)을 따른다.
export async function requestPasswordReset(
  email: string,
  captchaToken?: string,
): Promise<ActionResult<null>> {
  const issues = validateEmail(email);
  if (Object.keys(issues).length > 0) return toFieldErrors(issues);

  const [tErrors, t] = await Promise.all([
    getTranslations('errors'),
    getTranslations('resetPassword.errors'),
  ]);
  if (!(await allowAuthAttempt('reset'))) return fail('RATE_LIMITED', tErrors('RATE_LIMITED'));
  if (!(await isEmailRegistered(email))) {
    return fail('NOT_FOUND', tErrors('NOT_FOUND'), { email: t('unknownEmail') });
  }
  const supabase = await createSupabaseServerClient();
  const origin = await getRequestOrigin();
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    captchaToken,
    redirectTo: `${origin}/api/auth/callback?next=${encodeURIComponent('/reset-password')}`,
  });
  if (error) {
    if (error.code === 'captcha_failed')
      return fail('VALIDATION_FAILED', tErrors('CAPTCHA_FAILED'));
    if (error.code === 'over_email_send_rate_limit' || error.status === 429) {
      return fail('RATE_LIMITED', tErrors('RATE_LIMITED'));
    }
    return fail('INTERNAL', tErrors('INTERNAL'));
  }
  return ok(null);
}

// 새 비밀번호 저장 (API 3-1 updatePassword). 메일 링크로 들어와 세션이 생긴 사람만 할 수 있다. 저장하면 모든 기기에서 로그아웃하고 로그인 화면으로 보낸다.
// 바꾸고 나면 "비밀번호가 변경됐어요" 보안 알림 메일을 보낸다 (account.security, 동의와 상관없이).
export async function updatePassword(
  password: string,
  passwordConfirm: string,
): Promise<ActionResult<null>> {
  const issues = validateNewPassword(password, passwordConfirm);
  if (Object.keys(issues).length > 0) return toFieldErrors(issues);

  const [tErrors, t, locale] = await Promise.all([
    getTranslations('errors'),
    getTranslations('resetPassword.errors'),
    getLocale(),
  ]);
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === 'same_password') {
      return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
        password: t('samePassword'),
      });
    }
    if (error.code === 'weak_password') {
      return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
        password: t('weakPassword'),
      });
    }
    if (error.status === 401 || error.code === 'session_not_found') {
      return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
    }
    return fail('INTERNAL', tErrors('INTERNAL'));
  }
  const { data: auth } = await supabase.auth.getUser();
  const to = auth.user?.email;
  const origin = await getRequestOrigin();
  await supabase.auth.signOut({ scope: 'global' });
  if (to) after(() => sendPasswordChangedEmail({ to, locale, origin }));
  redirect({ href: '/login?reset=1', locale: locale as Locale });
  return fail('INTERNAL', tErrors('INTERNAL'));
}
