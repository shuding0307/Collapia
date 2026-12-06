'use server';

import { getTranslations } from 'next-intl/server';

import { getOrganizationById, isVerifiedOrgName } from '@/entities/org';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

import { validateBrandProfile, type BrandProfileInput } from '../model/validate';

function normalize(name: string) {
  return name.replace(/\s+/g, '').toLowerCase();
}

// 브랜드 페이지 기본 정보 저장 (API 3-10 updateBrandProfile). 그 브랜드의 owner · admin 만.
// 이미 인증된 다른 브랜드와 같은 이름은 안 되고, 인증된 브랜드는 이름을 바꿀 수 없다 (임시 결정, worklog 참고). 목업이라 저장은 하지 않는다.
// TODO(5단계): update_organization RPC (이름 정규화 중복 검사, 인증된 org 이름 잠금, 변경 이력).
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
  return ok(input);
}
