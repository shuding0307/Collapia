'use server';

import { getLocale, getTranslations } from 'next-intl/server';

import { redirect, type Locale } from '@/shared/i18n';
import { fail, type ActionResult } from '@/shared/lib';

import { safeNextPath, validateLogin, type LoginInput } from '../model/validate';

// 이메일 로그인 (API 3-1 signInWithEmail). 목업이라 계정은 확인하지 않고, 입력만 검증한 뒤 돌아갈 곳으로 보낸다.
// 로그인 실패는 이메일이 있는지 알려 주지 않는 한 가지 문구로 안내한다 (계정 존재 여부 노출 방지).
// 한도: IP 당 분당 5회 (policy/reports-and-sanctions 이용 한도). 정지된 계정은 로그인은 되고 쓰기만 막힌다.
// TODO(3단계): Supabase Auth signInWithPassword + 한도 + 세션 쿠키.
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
  redirect({ href: safeNextPath(next), locale: locale as Locale });
  return fail('INTERNAL', tErrors('INTERNAL'));
}
