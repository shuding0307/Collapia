'use server';

import { getLocale, getTranslations } from 'next-intl/server';

import { guardPublicForm } from '@/shared/api/guard-public-form';
import { createSupabasePublicClient } from '@/shared/api/supabase/public';
import { PRE_REGISTER_CONSENT_VERSION, PRE_REGISTER_RATE_LIMIT } from '@/shared/config/prelaunch';
import { fail, ok, toIssueCodes, type ActionResult } from '@/shared/lib';

import { creatorPreRegisterSchema, type CreatorPreRegisterDraft } from '../model/schema';

import { insertCreatorPreRegistration } from './preRegisterCreator.service';

interface Guard {
  /** 폼을 연 시각 (ms) */
  startedAt: number;
  /** 함정 입력칸 값 */
  honeypot: string;
}

// 크리에이터 사전 신청 (로그인 없음). 봇 거르기 → zod 검증 → 익명 키로 넣기.
// 함정 칸을 채운 봇에게는 실패를 알리지 않고 성공처럼 돌려준다.
export async function preRegisterCreator(
  input: CreatorPreRegisterDraft,
  guard: Guard,
): Promise<ActionResult<'registered' | 'duplicate'>> {
  const [tErrors, t, locale] = await Promise.all([
    getTranslations('errors'),
    getTranslations('preRegister.errors'),
    getLocale(),
  ]);

  const verdict = await guardPublicForm({
    honeypot: guard?.honeypot,
    startedAt: guard?.startedAt,
    bucket: 'pre-register',
    ...PRE_REGISTER_RATE_LIMIT,
  });
  if (verdict === 'bot') return ok('registered');
  if (verdict === 'tooFast') return fail('RATE_LIMITED', t('tooFast'));
  if (verdict === 'rateLimited') return fail('RATE_LIMITED', tErrors('RATE_LIMITED'));

  const parsed = creatorPreRegisterSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(
      Object.entries(toIssueCodes(parsed.error)).map(([field, code]) => [field, t(code)]),
    );
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), fieldErrors);
  }

  const outcome = await insertCreatorPreRegistration(createSupabasePublicClient(), parsed.data, {
    locale,
    consentVersion: PRE_REGISTER_CONSENT_VERSION,
  });
  if (outcome === 'failed') return fail('INTERNAL', tErrors('INTERNAL'));
  return ok(outcome);
}
