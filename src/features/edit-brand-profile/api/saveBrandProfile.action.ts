'use server';

import { getTranslations } from 'next-intl/server';

import { isVerifiedOrgName } from '@/entities/org';
import { getOrganizationById } from '@/entities/org/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { isOtherCountry } from '@/shared/config/other-country';
import { fail, isUuid, ok, type ActionResult } from '@/shared/lib';

import { validateBrandProfile, type BrandProfileInput } from '../model/validate';

function normalize(name: string) {
  return name.replace(/\s+/g, '').toLowerCase();
}

// 브랜드 페이지 기본 정보 저장 (API 3-10 updateBrandProfile). 그 브랜드의 owner · admin 만.
// 이미 인증된 다른 브랜드와 같은 이름은 안 되고, 인증된 브랜드는 이름을 바꿀 수 없다 (임시 결정, worklog 참고).
// 인증된 브랜드 이름 잠금 변경 이력은 TODO(5단계 후반: update_organization RPC).
export async function saveBrandProfile(
  orgId: string,
  input: BrandProfileInput,
): Promise<ActionResult<BrandProfileInput>> {
  const [tErrors, t, viewer, org] = await Promise.all([
    getTranslations('errors'),
    getTranslations('brandSettings.profile.errors'),
    getViewer(),
    getOrganizationById(orgId),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (!org) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  const role = viewer.orgs.find((item) => item.slug === org.slug)?.role;
  if (role !== 'owner' && role !== 'admin') return fail('FORBIDDEN', tErrors('FORBIDDEN'));

  const issues = validateBrandProfile(input);
  const renamed = normalize(input.name) !== normalize(org.name);
  if (!issues.name && renamed) {
    if (org.verification.isVerified) issues.name = { code: 'nameLocked' };
    else if (await isVerifiedOrgName(input.name)) issues.name = { code: 'brandNameTaken' };
  }
  if (Object.keys(issues).length > 0) {
    const fieldErrors = Object.fromEntries(
      Object.entries(issues).map(([field, issue]) => [field, t(issue.code, issue.params)]),
    );
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), fieldErrors);
  }
  if (!isUuid(org.id)) return ok(input);

  // 실제 브랜드: DB 에 저장 (RLS 가 owner·admin 만 허용한다). 같은 이름의 인증된 브랜드는 DB 트리거도 막는다.
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('organizations')
    .update({
      name: input.name.trim(),
      description: input.description.trim() || null,
      website: input.website.trim() || null,
      industry: input.industry || null,
      country: input.country || null,
      country_text: isOtherCountry(input.country) ? input.countryText.trim() : null,
    })
    .eq('id', org.id)
    .select('id');
  if (error) {
    if (error.message === 'CONFLICT') {
      return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
        name: t('brandNameTaken'),
      });
    }
    return fail('INTERNAL', tErrors('INTERNAL'));
  }
  if (!data || data.length === 0) return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  return ok(input);
}
