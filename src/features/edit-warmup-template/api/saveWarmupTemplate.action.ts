'use server';

import { getTranslations } from 'next-intl/server';

import { validateWarmupSteps, type WarmupStepDraft } from '@/entities/job';
import { toTemplateJson } from '@/entities/job/server';
import { getOrganizationById } from '@/entities/org/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { fail, isUuid, ok, type ActionResult } from '@/shared/lib';

// 브랜드 기본 웜업 템플릿 저장 (API 3-10 saveWarmupTemplate, ADR-0018). 그 브랜드의 owner · admin 만 (브랜드 설정과 같은 권한).
// 캔버스 UGC 공고를 등록할 때 이 템플릿을 불러와 공고마다 고친다. 이미 올린 공고·진행 중인 협업은 바뀌지 않는다.
// 목업 브랜드는 저장하지 않는다.
export async function saveWarmupTemplate(
  orgId: string,
  steps: WarmupStepDraft[],
): Promise<ActionResult<null>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('brandSettings.warmup.errors'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  const org = await getOrganizationById(orgId);
  if (!org) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  const role = viewer.orgs.find((item) => item.slug === org.slug)?.role;
  if (role !== 'owner' && role !== 'admin') return fail('FORBIDDEN', tErrors('FORBIDDEN'));

  const issues = validateWarmupSteps(steps);
  if (Object.keys(issues).length > 0) {
    return fail(
      'VALIDATION_FAILED',
      tErrors('VALIDATION_FAILED'),
      Object.fromEntries(
        Object.entries(issues).map(([key, issue]) => [
          key,
          issue.code === 'required' ? t('required') : t(issue.code, { max: issue.max ?? 0 }),
        ]),
      ),
    );
  }
  if (!isUuid(org.id) || !isUuid(viewer.id)) return ok(null);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from('warmup_templates').upsert({
    org_id: org.id,
    steps: toTemplateJson(steps) as unknown as never,
    updated_by: viewer.id,
  });
  return error ? fail('INTERNAL', tErrors('INTERNAL')) : ok(null);
}
