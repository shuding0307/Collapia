import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '@/shared/types/database';

import type { BrandPreRegisterValues } from '../model/schema';

export type PreRegisterOutcome = 'registered' | 'duplicate' | 'failed';

interface Meta {
  locale: string;
  consentVersion: string;
}

// 기업 파트너 사전 신청 한 건을 넣는다. 넣기 권한만 있어서 돌려받지 않는다(.select() 없음).
// 같은 이메일(unique 위반 23505)은 'duplicate'. 동의 시각은 DB 트리거가 채운다.
export async function insertBrandPreRegistration(
  client: SupabaseClient<Database>,
  values: BrandPreRegisterValues,
  { locale, consentVersion }: Meta,
): Promise<PreRegisterOutcome> {
  const { error } = await client.from('brand_pre_registrations').insert({
    company_name: values.companyName,
    contact_name: values.contactName,
    email: values.email,
    website: values.website,
    creator_types: values.creatorTypes,
    creator_types_other: values.creatorTypesOther,
    expected_creators: values.expectedCreators,
    monthly_campaigns: values.monthlyCampaigns,
    recruiting_methods: values.recruitingMethods,
    recruiting_methods_other: values.recruitingMethodsOther,
    marketing_opt_in: values.marketingOptIn,
    consent_version: consentVersion,
    locale,
  });
  if (!error) return 'registered';
  if (error.code === '23505') return 'duplicate';
  console.error('brand pre-registration insert failed', error.code);
  return 'failed';
}
