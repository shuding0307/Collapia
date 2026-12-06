'use server';

import { getLocale, getTranslations } from 'next-intl/server';

import { isVerifiedOrgName } from '@/entities/org';
import { redirect, type Locale } from '@/shared/i18n';
import { fail, type ActionResult } from '@/shared/lib';

import type {
  CompanyAfter,
  CompanyInfoInput,
  CreatorInfoInput,
  ManagerInfoInput,
} from '../model/types';
import {
  validateCompanyInfo,
  validateCreatorInfo,
  validateManagerInfo,
  type Issues,
} from '../model/validate';

// 온보딩 마무리 (API 3-1 completeOnboarding). 목업이라 저장은 하지 않고 검증한 뒤 다음 화면으로 보낸다.
// TODO(3단계): profiles.account_type 과 역할별 프로필·브랜드 행 생성 + handle 자동 생성 + Supabase 세션.

async function failure(issues: Issues) {
  const [tErrors, t] = await Promise.all([
    getTranslations('errors'),
    getTranslations('onboarding.errors'),
  ]);
  const fieldErrors = Object.fromEntries(
    Object.entries(issues).map(([field, issue]) => [field, t(issue.code, issue.params)]),
  );
  return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), fieldErrors);
}

async function go(href: string): Promise<ActionResult<null>> {
  const [tErrors, locale] = await Promise.all([getTranslations('errors'), getLocale()]);
  redirect({ href, locale: locale as Locale });
  return fail('INTERNAL', tErrors('INTERNAL'));
}

// 크리에이터는 프로필 주소(handle)를 묻지 않고 임의로 만든다 (나중에 프로필 편집에서 바꾼다). 다음은 프로필 작성(02).
export async function completeCreatorOnboarding(
  input: CreatorInfoInput,
): Promise<ActionResult<null>> {
  const issues = validateCreatorInfo(input);
  if (Object.keys(issues).length > 0) return failure(issues);
  return go('/me/profile');
}

// 회사는 다음이 인증 배지 신청(05)이고 "나중에 하기"로 건너뛸 수 있다. 건너뛰면 미인증으로 시작한다.
export async function completeCompanyOnboarding(
  input: CompanyInfoInput,
  after: CompanyAfter,
): Promise<ActionResult<null>> {
  const issues = validateCompanyInfo(input);
  if (!issues.brandName && (await isVerifiedOrgName(input.brandName))) {
    issues.brandName = { code: 'brandNameTaken' };
  }
  if (Object.keys(issues).length > 0) return failure(issues);
  return go(after === 'verify' ? '/me/verify' : '/studio/jobs/new');
}

// 매니저는 인증 단계 없이 시작하고, 다음은 대행 브랜드 연결(05-2).
export async function completeManagerOnboarding(
  input: ManagerInfoInput,
): Promise<ActionResult<null>> {
  const issues = validateManagerInfo(input);
  if (Object.keys(issues).length > 0) return failure(issues);
  return go('/me/brands');
}
