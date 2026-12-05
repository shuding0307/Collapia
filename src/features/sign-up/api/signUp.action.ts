'use server';

import { getLocale, getTranslations } from 'next-intl/server';

import { redirect, type Locale } from '@/shared/i18n';
import { fail, type ActionResult } from '@/shared/lib';

import { validateSignup, type SignupInput } from '../model/validate';

// 이메일 가입 (API 3-1 signUpWithEmail). 목업이라 계정은 만들지 않고 검증 뒤 온보딩으로 보낸다.
// TODO(3단계): Supabase Auth 가입 + 이메일 인증 메일 + 동의 기록(consents) 저장.
export async function signUpWithEmail(input: SignupInput): Promise<ActionResult<null>> {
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
  redirect({ href: '/onboarding', locale: locale as Locale });
  return fail('INTERNAL', tErrors('INTERNAL'));
}
