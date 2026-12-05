'use server';

import { getTranslations } from 'next-intl/server';

import { isVerifiedOrgName } from '@/entities/org';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

import { validateNewBrand, type NewBrandInput } from '../model/validate';

// 새 브랜드 페이지 만들기 (API 3-4 createOrganization). 대행하는 브랜드의 페이지가 아직 없을 때 매니저가 만든다.
// 미인증·owner 없음으로 시작하고 만든 사람을 기록한다 (policy/brand-verification 브랜드 넘겨받기). 목업이라 저장은 하지 않는다.
// TODO(5단계): create_organization RPC (slug 자동 생성, name_normalized 중복 검사, 만든 매니저 org_members 등록).
export async function createBrand(input: NewBrandInput): Promise<ActionResult<{ name: string }>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('newBrand.errors'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'manager') return fail('FORBIDDEN', tErrors('FORBIDDEN'));

  const issues = validateNewBrand(input);
  if (!issues.name && (await isVerifiedOrgName(input.name))) {
    issues.name = { code: 'brandNameTaken' };
  }
  if (Object.keys(issues).length > 0) {
    const fieldErrors = Object.fromEntries(
      Object.entries(issues).map(([field, issue]) => [field, t(issue.code, issue.params)]),
    );
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), fieldErrors);
  }
  return ok({ name: input.name.trim() });
}
