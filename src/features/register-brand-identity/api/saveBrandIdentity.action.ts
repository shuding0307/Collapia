'use server';

import { getTranslations } from 'next-intl/server';

import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

import { IDENTITY_LIMITS, validateIdentity, type BrandIdentityInput } from '../model/validate';

// 브랜드 신원정보 등록 (API 3-11 saveBrandIdentity, policy/collaboration-agreement 흐름 1). 그 브랜드의 회사·매니저만.
// 선정하려면 등록돼 있어야 하고, 크리에이터는 조건에 동의하기 전에 이 정보를 본다. 목업이라 저장은 하지 않는다.
// TODO(6단계): save_brand_identity RPC (brand_identities 행, 변경 이력 보관, 이미 보낸 조건서에는 스냅샷이라 영향 없음).
export async function saveBrandIdentity(
  orgSlug: string,
  input: BrandIdentityInput,
): Promise<ActionResult<BrandIdentityInput>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('brandIdentity.errors'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (
    (viewer.role !== 'company' && viewer.role !== 'manager') ||
    !viewer.orgs.some((org) => org.slug === orgSlug)
  ) {
    return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  }

  const issues = validateIdentity(input);
  if (Object.keys(issues).length > 0) {
    const fieldErrors = Object.fromEntries(
      Object.entries(issues).map(([field, issue]) => [
        field,
        t(issue, { max: IDENTITY_LIMITS[field as keyof typeof IDENTITY_LIMITS] ?? 0 }),
      ]),
    );
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), fieldErrors);
  }
  return ok(input);
}
