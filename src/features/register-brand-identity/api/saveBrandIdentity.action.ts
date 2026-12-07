'use server';

import { getTranslations } from 'next-intl/server';

import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

import { IDENTITY_LIMITS, validateIdentity, type BrandIdentityInput } from '../model/validate';

// 브랜드 신원정보 등록 (API 3-11 saveBrandIdentity, policy/collaboration-agreement 흐름 1). 그 브랜드의 회사·매니저만.
// 선정하려면 등록돼 있어야 하고, 크리에이터는 조건에 동의하기 전에 이 정보를 본다.
// 실제 브랜드는 save_brand_identity RPC (brand_identities 한 행, 이미 보낸 조건서에는 스냅샷이라 영향 없음). DB 에 없는 목업 브랜드는 저장하지 않는다.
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

  const supabase = await createSupabaseServerClient();
  const { data: org } = await supabase
    .from('organizations')
    .select('id')
    .eq('slug', orgSlug)
    .maybeSingle();
  if (!org) return ok(input);

  const isBusiness = input.kind === 'business';
  const { error } = await supabase.rpc('save_brand_identity', {
    p_org_id: org.id,
    p_kind: input.kind,
    p_name: input.name.trim(),
    p_phone: input.phone.trim(),
    p_representative: isBusiness ? (input.representative?.trim() ?? undefined) : undefined,
    p_address: isBusiness ? (input.address?.trim() ?? undefined) : undefined,
    p_registration_number: isBusiness ? (input.registrationNumber?.trim() ?? undefined) : undefined,
  });
  if (error) {
    const code: ErrorCode = (ERROR_CODES as readonly string[]).includes(error.message)
      ? (error.message as ErrorCode)
      : 'INTERNAL';
    return fail(code, tErrors(code));
  }
  return ok(input);
}
