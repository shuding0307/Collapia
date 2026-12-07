import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';

import type { BrandIdentity } from '../model/types';

import { getMockBrandIdentity, isMockIdentityOrg } from './mockBrandIdentities';

// 브랜드가 등록해 둔 신원정보. 선정하려면 있어야 하고, 크리에이터는 조건서의 스냅샷으로 본다.
// 목업 브랜드면 가짜 데이터, 아니면 brand_identities (RLS: 그 브랜드 멤버만). 쿠키를 읽으므로 <Suspense> 안에서 부른다.
export async function getBrandIdentity(orgSlug: string): Promise<BrandIdentity | null> {
  if (isMockIdentityOrg(orgSlug)) return getMockBrandIdentity(orgSlug);

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('brand_identities')
    .select(
      'kind, name, representative, address, phone, registration_number, organizations!inner(slug)',
    )
    .eq('organizations.slug', orgSlug)
    .maybeSingle();
  if (!data) return null;
  return {
    kind: data.kind,
    name: data.name,
    representative: data.representative,
    address: data.address,
    phone: data.phone,
    registrationNumber: data.registration_number,
  };
}
