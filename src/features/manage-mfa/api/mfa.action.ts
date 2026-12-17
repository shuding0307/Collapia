'use server';

import { cookies } from 'next/headers';
import { getLocale, getTranslations } from 'next-intl/server';

import { getViewer, MFA_SKIP_COOKIE, MFA_SKIP_DAYS } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { redirect, type Locale } from '@/shared/i18n';
import { fail, ok, safeNextPath, type ActionResult } from '@/shared/lib';

import { MFA_CODE_PATTERN, normalizeMfaCode } from '../model/validate';

export interface MfaEnrollment {
  factorId: string;
  /** QR 코드 (SVG 데이터 주소) */
  qrCode: string;
  /** QR 을 못 읽을 때 직접 입력하는 키 */
  secret: string;
}

// 인증 앱 등록 시작 (API 3-1 enrollMfa). 끝까지 가지 못한 이전 등록(미확인)은 지우고 새로 시작한다.
export async function startMfaEnroll(): Promise<ActionResult<MfaEnrollment>> {
  const [tErrors, t] = await Promise.all([
    getTranslations('errors'),
    getTranslations('mfa.errors'),
  ]);
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));

  const { data: factors } = await supabase.auth.mfa.listFactors();
  for (const factor of factors?.all ?? []) {
    if (factor.factor_type === 'totp' && factor.status === 'unverified') {
      await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
  }
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName: `COLLAPIA ${new Date().toISOString()}`,
  });
  if (error || !data) return fail('INTERNAL', t('enrollFailed'));
  return ok({ factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret });
}

// 등록 확인 (API 3-1 verifyMfa): 앱에 뜬 6자리 숫자를 맞으면 이 세션이 MFA 를 마친 것(aal2)이 된다.
export async function confirmMfaEnroll(
  factorId: string,
  code: string,
): Promise<ActionResult<null>> {
  const [tErrors, t] = await Promise.all([
    getTranslations('errors'),
    getTranslations('mfa.errors'),
  ]);
  const normalized = normalizeMfaCode(code);
  if (!MFA_CODE_PATTERN.test(normalized)) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { code: t('codeFormat') });
  }
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: normalized });
  if (error)
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { code: t('codeWrong') });
  return ok(null);
}

// 로그인 뒤 MFA 확인: 등록해 둔 인증 앱의 6자리 숫자를 맞으면 돌아갈 곳으로 간다.
export async function verifyMfaCode(
  code: string,
  next: string | undefined,
): Promise<ActionResult<null>> {
  const [tErrors, t, locale] = await Promise.all([
    getTranslations('errors'),
    getTranslations('mfa.errors'),
    getLocale(),
  ]);
  const normalized = normalizeMfaCode(code);
  if (!MFA_CODE_PATTERN.test(normalized)) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { code: t('codeFormat') });
  }
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const factor = factors?.totp.find((item) => item.status === 'verified');
  if (!factor) return fail('FORBIDDEN', t('noFactor'));
  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId: factor.id,
    code: normalized,
  });
  if (error)
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { code: t('codeWrong') });
  redirect({ href: safeNextPath(next), locale: locale as Locale });
  return ok(null);
}

// 2단계 인증 등록을 나중에 하기 (회사 대표만). 관리자는 DB 가 인증을 요구해서 미룰 수 없다.
export async function skipMfaSetup(): Promise<ActionResult<null>> {
  const tErrors = await getTranslations('errors');
  const viewer = await getViewer();
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role === 'admin') return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  (await cookies()).set(MFA_SKIP_COOKIE, '1', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MFA_SKIP_DAYS * 24 * 60 * 60,
  });
  return ok(null);
}
