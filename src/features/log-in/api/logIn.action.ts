'use server';

import { getLocale, getTranslations } from 'next-intl/server';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { allowAuthAttempt } from '@/shared/api/auth-attempt-limit';
import { isEmailRegistered } from '@/shared/api/supabase/email-registered';
import { redirect, type Locale } from '@/shared/i18n';
import { fail, safeNextPath, type ActionResult } from '@/shared/lib';

import { validateLogin, type LoginInput } from '../model/validate';

// 이메일 로그인 (API 3-1 signInWithEmail). Supabase Auth 로 확인한다.
// 실패하면 가입되지 않은 이메일인지, 비밀번호가 틀렸는지를 따로 알려 준다 (수현 결정, 2026-12-06). Supabase 는 둘을 구분해 주지 않아서
// 실패했을 때만 이메일이 있는지 따로 찾아본다. 가입 여부를 알아낼 수 있는 대신 한도(IP 당 분당 5회, Supabase Auth 의 로그인 한도 + 10단계 레이트리밋)로 막는다.
export async function logInWithEmail(
  input: LoginInput,
  next: string | undefined,
  captchaToken?: string,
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

  if (!(await allowAuthAttempt('login'))) return fail('RATE_LIMITED', tErrors('RATE_LIMITED'));

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: input.email.trim(),
    password: input.password,
    options: { captchaToken },
  });

  if (error) {
    if (error.code === 'invalid_credentials') {
      const registered = await isEmailRegistered(input.email);
      return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'), {
        [registered ? 'password' : 'email']: t(registered ? 'wrongPassword' : 'unknownEmail'),
      });
    }
    if (error.code === 'email_not_confirmed') {
      return fail('UNAUTHENTICATED', t('emailNotConfirmed'));
    }
    if (error.code === 'captcha_failed') {
      return fail('VALIDATION_FAILED', tErrors('CAPTCHA_FAILED'));
    }
    if (error.code === 'over_request_rate_limit' || error.status === 429) {
      return fail('RATE_LIMITED', tErrors('RATE_LIMITED'));
    }
    return fail('INTERNAL', tErrors('INTERNAL'));
  }

  // 온보딩을 아직 마치지 않았으면 가려던 곳 대신 온보딩으로 보낸다.
  const { data: profile } = await supabase
    .from('profiles')
    .select('onboarded_at')
    .eq('id', data.user.id)
    .maybeSingle();
  redirect({
    href: profile?.onboarded_at ? safeNextPath(next) : '/onboarding',
    locale: locale as Locale,
  });
  return fail('INTERNAL', tErrors('INTERNAL'));
}
