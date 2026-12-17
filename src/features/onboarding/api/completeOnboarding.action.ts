'use server';

import { headers } from 'next/headers';
import { getLocale, getTranslations } from 'next-intl/server';

import type { BrandSearchResult } from '@/entities/org';
import { searchBrandsByName } from '@/entities/org/server';
import { getAuthUser } from '@/entities/viewer';
import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { normalizeLanguages } from '@/shared/config/languages';
import { isOtherCountry } from '@/shared/config/other-country';
import { isPrelaunchMode } from '@/shared/config/prelaunch';
import { redirect, type Locale } from '@/shared/i18n';
import { fail, ok, type ActionResult } from '@/shared/lib';

import type {
  CompanyAfter,
  CompanyInfoInput,
  CreatorInfoInput,
  JoinBrandInput,
  ManagerInfoInput,
} from '../model/types';
import {
  validateCompanyInfo,
  validateCreatorInfo,
  validateJoinBrand,
  validateManagerInfo,
  type Issues,
} from '../model/validate';

// 온보딩 마무리 (API 3-1 completeOnboarding): `complete_onboarding` RPC 한 번에 역할 저장, 역할별 프로필·브랜드 행 생성, 동의 기록 저장이 같이 된다.
// 가입 화면에서 받은 동의는 계정 메타데이터(consents)에 실려 있고, 그걸 그대로 RPC 에 넘긴다. 크리에이터의 프로필 주소(handle)는 DB 가 임의로 만든다.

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

// 사전 신청 모드에서 회사 가입만 열어 둔 동안 크리에이터 · 매니저 가입을 서버에서도 막는다 (화면에서 숨기는 것만으로는 부족하다).
async function closedRole(): Promise<ActionResult<null> | null> {
  if (!isPrelaunchMode()) return null;
  const t = await getTranslations('onboarding.errors');
  return fail('FORBIDDEN', t('roleClosed'));
}

async function go(href: string): Promise<ActionResult<null>> {
  const [tErrors, locale] = await Promise.all([getTranslations('errors'), getLocale()]);
  redirect({ href, locale: locale as Locale });
  return fail('INTERNAL', tErrors('INTERNAL'));
}

type RpcParams = {
  p_account_type: 'creator' | 'company' | 'manager';
  p_display_name: string;
  p_country: string;
  p_languages: string[];
  p_categories?: string[];
  p_org_name?: string;
  p_org_website?: string;
  p_org_industry?: string;
  p_org_country?: string;
  p_agency_name?: string;
  p_manager_type?: 'individual' | 'agency';
  p_org_join_id?: string;
};

// 회사 가입의 추가 저장. 가입한 사람의 브랜드가 방금 만들어진 하나뿐이라서 만든 사람(created_by)으로 찾는다.
//  · countryText: 국가를 직접 적었을 때의 국가명
//  · authorityAck: "이 회사를 대표할 권한이 있다" 동의 시각을 남긴다 (사용자에게는 쓰기 권한이 없어서 service role 로)
interface CompanyExtras {
  countryText?: string;
  authorityAck?: boolean;
}

async function saveOnboarding(
  params: RpcParams,
  nextHref: string,
  extras: CompanyExtras = {},
): Promise<ActionResult<null>> {
  const [tErrors, t] = await Promise.all([
    getTranslations('errors'),
    getTranslations('onboarding.errors'),
  ]);
  const user = await getAuthUser();
  if (!user) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));

  const supabase = await createSupabaseServerClient();
  // 메타데이터는 세션 토큰이 아니라 서버에서 새로 읽는다 (카카오 가입은 콜백에서 막 저장했을 수 있다).
  const { data: userData } = await supabase.auth.getUser();
  const meta = userData.user?.user_metadata as
    { consents?: Record<string, boolean>; consent_version?: string } | undefined;
  if (!meta?.consents) return fail('CONSENT_REQUIRED', t('consentMissing'));

  const list = await headers();
  const forwarded = list.get('x-forwarded-for')?.split(',')[0]?.trim();
  const { error } = await supabase.rpc('complete_onboarding', {
    ...params,
    p_consents: meta.consents,
    p_document_version: meta.consent_version ?? 'unknown',
    p_ip: forwarded || undefined,
    p_user_agent: list.get('user-agent')?.slice(0, 500) ?? undefined,
  });

  if (error) {
    // RPC 오류는 message 에 에러 코드, details 에 자세한 이유가 온다 (private.raise_app_error).
    if (error.message === 'CONSENT_REQUIRED') return fail('CONSENT_REQUIRED', t('consentMissing'));
    if (error.message === 'CONFLICT') {
      if (error.details.includes('already onboarded')) return go('/');
      if (error.details.includes('verified organization')) {
        return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
          brandName: t('brandNameTaken'),
        });
      }
      return fail('CONFLICT', tErrors('CONFLICT'));
    }
    if (error.message === 'VALIDATION_FAILED')
      return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'));
    return fail('INTERNAL', tErrors('INTERNAL'));
  }
  if (extras.countryText) {
    await supabase
      .from('organizations')
      .update({ country_text: extras.countryText })
      .eq('created_by', user.id);
  }
  if (extras.authorityAck) {
    await createSupabaseAdminClient()
      .from('organizations')
      .update({ authority_ack_at: new Date().toISOString() })
      .eq('created_by', user.id);
  }
  return go(nextHref);
}

// 크리에이터: 프로필 주소(handle)는 묻지 않고 DB 가 임의로 만든다 (나중에 프로필 편집에서 바꾼다). 다음은 프로필 작성(02).
export async function completeCreatorOnboarding(
  raw: CreatorInfoInput,
): Promise<ActionResult<null>> {
  const closed = await closedRole();
  if (closed) return closed;
  const input = { ...raw, languages: normalizeLanguages(raw.languages) };
  const issues = validateCreatorInfo(input);
  if (Object.keys(issues).length > 0) return failure(issues);
  return saveOnboarding(
    {
      p_account_type: 'creator',
      p_display_name: input.displayName.trim(),
      p_country: input.country,
      p_languages: input.languages,
      p_categories: input.categories,
    },
    '/me/profile',
  );
}

// 회사: 브랜드(조직)와 owner 멤버가 같이 만들어진다. 다음이 인증 배지 신청(05)이고 "나중에 하기"로 건너뛸 수 있다 (건너뛰면 미인증으로 시작).
// 이미 인증된 브랜드와 같은 이름이면 DB 가 막는다.
export async function completeCompanyOnboarding(
  input: CompanyInfoInput,
  after: CompanyAfter,
): Promise<ActionResult<null>> {
  const issues = validateCompanyInfo(input);
  if (Object.keys(issues).length > 0) return failure(issues);
  return saveOnboarding(
    {
      p_account_type: 'company',
      p_display_name: input.brandName.trim(),
      p_country: input.country,
      p_languages: [],
      p_org_name: input.brandName.trim(),
      p_org_website: input.website.trim(),
      p_org_industry: input.industry,
      p_org_country: input.country,
    },
    after === 'verify' ? '/me/verify' : '/studio/jobs/new',
    {
      countryText: isOtherCountry(input.country) ? input.countryText.trim() : undefined,
      authorityAck: input.representativeAck,
    },
  );
}

// 회사 (기존 브랜드에 합류): 브랜드와 owner 는 만들지 않고 합류 요청만 남긴다. 그 브랜드의 owner · admin 이 수락하면 사원이 된다.
// 대표 권한 동의 · 2단계 인증은 새 브랜드를 만든 사람(owner)만 받는다. 다음은 승인 대기 안내.
export async function completeCompanyJoinOnboarding(
  input: JoinBrandInput,
): Promise<ActionResult<null>> {
  const issues = validateJoinBrand(input);
  if (Object.keys(issues).length > 0) return failure(issues);
  const country = (await getLocale()) === 'ko' ? 'KR' : 'US';
  return saveOnboarding(
    {
      p_account_type: 'company',
      p_display_name: input.name.trim(),
      p_country: country,
      p_languages: [],
      p_org_join_id: input.orgId,
    },
    '/me/brand-pending',
  );
}

// 합류할 브랜드를 이름으로 찾는다 (로그인한 사람만, 온보딩 중이라 아직 viewer 가 없어서 인증 사용자로 확인한다).
export async function searchBrandsToJoin(
  query: string,
): Promise<ActionResult<BrandSearchResult[]>> {
  const tErrors = await getTranslations('errors');
  if (!(await getAuthUser())) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  return ok(await searchBrandsByName(query.trim().slice(0, 80), []));
}

// 매니저: 인증 단계 없이 시작하고, 다음은 대행 브랜드 연결(05-2). 매니저 폼에는 국가를 묻지 않아 화면 언어로 정한다.
export async function completeManagerOnboarding(
  input: ManagerInfoInput,
): Promise<ActionResult<null>> {
  const closed = await closedRole();
  if (closed) return closed;
  const issues = validateManagerInfo(input);
  if (Object.keys(issues).length > 0) return failure(issues);
  const country = (await getLocale()) === 'ko' ? 'KR' : 'US';
  return saveOnboarding(
    {
      p_account_type: 'manager',
      p_display_name: input.name.trim(),
      p_country: country,
      p_languages: [],
      p_agency_name: input.agencyName.trim() || undefined,
      p_manager_type: input.type,
    },
    '/me/brands',
  );
}
