'use server';

import { cookies } from 'next/headers';
import { redirect as redirectTo } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';

import { allowAuthAttempt } from '@/shared/api/auth-attempt-limit';
import { isEmailRegistered } from '@/shared/api/supabase/email-registered';
import { isOAuthProviderEnabled } from '@/shared/api/supabase/oauth-providers';
import { getRequestOrigin } from '@/shared/api/supabase/request-origin';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { redirect, type Locale } from '@/shared/i18n';
import { fail, type ActionResult } from '@/shared/lib';

import {
  SIGNUP_CONSENT_COOKIE,
  SIGNUP_DOCUMENT_VERSION,
  toConsentPayload,
} from '../model/consents';
import {
  REQUIRED_CONSENTS,
  validateSignup,
  type SignupConsents,
  type SignupInput,
} from '../model/validate';

// 가입 뒤 메일의 링크가 돌아올 곳. 인증하면 역할 선택(온보딩)으로 간다.
async function callbackUrl(origin: string) {
  return `${origin}/api/auth/callback?next=${encodeURIComponent('/onboarding')}`;
}

// 이메일 가입 (API 3-1 signUpWithEmail). 로그인 계정만 만들고 인증 메일을 보낸다 (트리거가 빈 profiles 를 만든다).
// 가입 화면에서 받은 동의는 계정 메타데이터에 실어 두었다가 온보딩 완료 때 consent_records 로 저장한다.
// 이미 가입된 이메일이면 알려 준다 (로그인과 같은 방식, 수현 결정). 봇 차단(Turnstile)은 captchaToken 을 Supabase Auth 가 확인한다 (사이트 키·대시보드 설정이 있을 때).
export async function signUpWithEmail(
  input: SignupInput,
  captchaToken?: string,
): Promise<ActionResult<null>> {
  const [tErrors, t, locale] = await Promise.all([
    getTranslations('errors'),
    getTranslations('signup.errors'),
    getLocale(),
  ]);

  const issues = validateSignup(input);
  if (Object.keys(issues).length > 0) {
    const fieldErrors = Object.fromEntries(
      Object.entries(issues).map(([field, issue]) => [field, t(issue.code, issue.params)]),
    );
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), fieldErrors);
  }

  if (!(await allowAuthAttempt('signup'))) return fail('RATE_LIMITED', tErrors('RATE_LIMITED'));

  const email = input.email.trim();
  if (await isEmailRegistered(email)) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { email: t('emailTaken') });
  }

  const supabase = await createSupabaseServerClient();
  const origin = await getRequestOrigin();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: input.password,
    options: {
      captchaToken,
      emailRedirectTo: await callbackUrl(origin),
      data: {
        locale,
        consents: toConsentPayload(input.consents),
        consent_version: SIGNUP_DOCUMENT_VERSION,
      },
    },
  });

  if (error) {
    if (error.code === 'captcha_failed')
      return fail('VALIDATION_FAILED', tErrors('CAPTCHA_FAILED'));
    if (error.code === 'weak_password') {
      return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
        password: t('weakPassword'),
      });
    }
    if (error.code === 'email_address_invalid') {
      return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { email: t('invalidEmail') });
    }
    if (error.code === 'over_email_send_rate_limit' || error.status === 429) {
      return fail('RATE_LIMITED', tErrors('RATE_LIMITED'));
    }
    return fail('INTERNAL', tErrors('INTERNAL'));
  }

  // 메일 인증을 끈 환경이면 바로 로그인된 상태라서 역할 선택으로, 아니면 "메일을 확인해 주세요" 화면으로 간다.
  redirect({
    href: data.session ? '/onboarding' : `/signup/verify?email=${encodeURIComponent(email)}`,
    locale: locale as Locale,
  });
  return fail('INTERNAL', tErrors('INTERNAL'));
}

// 인증 메일 다시 보내기 (API 3-1 resendSignupEmail).
export async function resendSignupEmail(
  email: string,
  captchaToken?: string,
): Promise<ActionResult<null>> {
  const [tErrors, origin] = await Promise.all([getTranslations('errors'), getRequestOrigin()]);
  if (!(await allowAuthAttempt('resend'))) return fail('RATE_LIMITED', tErrors('RATE_LIMITED'));
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: { captchaToken, emailRedirectTo: await callbackUrl(origin) },
  });
  if (error) {
    if (error.code === 'captcha_failed')
      return fail('VALIDATION_FAILED', tErrors('CAPTCHA_FAILED'));
    if (error.code === 'over_email_send_rate_limit' || error.status === 429) {
      return fail('RATE_LIMITED', tErrors('RATE_LIMITED'));
    }
    return fail('INTERNAL', tErrors('INTERNAL'));
  }
  return { ok: true, data: null };
}

// 카카오로 가입 (API 3-1 signInWithKakao). 필수 동의를 확인하고, 동의를 쿠키에 잠깐 둔 뒤 카카오로 보낸다.
// 돌아오면 /api/auth/callback 이 동의를 계정 메타데이터로 옮기고 쿠키를 지운다.
// 카카오 provider 는 Supabase 대시보드에서 켜야 한다 (dev-plan 7-3). 꺼져 있으면 안내 문구를 돌려준다.
export async function startKakaoSignup(consents: SignupConsents): Promise<ActionResult<null>> {
  const [tErrors, t] = await Promise.all([
    getTranslations('errors'),
    getTranslations('signup.errors'),
  ]);
  const fieldErrors: Record<string, string> = {};
  for (const key of REQUIRED_CONSENTS) {
    if (!consents[key]) fieldErrors[`consents.${key}`] = t('consentRequired');
  }
  if (Object.keys(fieldErrors).length > 0) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), fieldErrors);
  }

  if (!(await isOAuthProviderEnabled('kakao'))) return fail('INTERNAL', t('kakaoUnavailable'));

  const supabase = await createSupabaseServerClient();
  const origin = await getRequestOrigin();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'kakao',
    options: { redirectTo: await callbackUrl(origin), skipBrowserRedirect: true },
  });
  if (error || !data.url) return fail('INTERNAL', t('kakaoUnavailable'));

  (await cookies()).set(
    SIGNUP_CONSENT_COOKIE,
    JSON.stringify({ consents: toConsentPayload(consents), version: SIGNUP_DOCUMENT_VERSION }),
    { path: '/', httpOnly: true, sameSite: 'lax', maxAge: 60 * 60 },
  );
  redirectTo(data.url);
  return fail('INTERNAL', tErrors('INTERNAL'));
}
