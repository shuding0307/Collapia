'use server';

import { getTranslations } from 'next-intl/server';

import { listOrgJobs } from '@/entities/job';
import { getOrganizationBySlug } from '@/entities/org/server';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

import type { JobDraft, PostingOrg } from '../model/draft';
import { validateJobDraft, type Issues } from '../model/validate';

// 공고 임시저장·게시 (API 3-5 saveJobDraft, publishJob). 목업이라 저장은 하지 않고 검증까지만 한다.
// TODO(5단계): save_job_draft / publish_job RPC (미인증 동시 게시 3개 제한은 DB 가 org 행을 잠그고 다시 확인) + revalidateTag.

async function guard(orgId: string) {
  const [tErrors, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return { failure: fail('UNAUTHENTICATED' as const, tErrors('UNAUTHENTICATED')) };
  if (viewer.role !== 'company' && viewer.role !== 'manager') {
    return { failure: fail('FORBIDDEN' as const, tErrors('FORBIDDEN')) };
  }
  // 연결된(active) 브랜드에만 올릴 수 있다. 연결 요청 중인 브랜드로는 올리지 못한다.
  let org: PostingOrg | null = null;
  for (const membership of viewer.orgs) {
    const found = await getOrganizationBySlug(membership.slug);
    if (found?.id === orgId) {
      org = {
        id: found.id,
        name: found.name,
        isVerified: found.verification.isVerified,
        openJobCount: (await listOrgJobs(found.id)).length,
      };
    }
  }
  if (orgId !== '' && !org) return { failure: fail('FORBIDDEN' as const, tErrors('FORBIDDEN')) };
  return { tErrors, org };
}

async function toResult(issues: Issues, tErrors: Awaited<ReturnType<typeof getTranslations>>) {
  if (Object.keys(issues).length === 0) return ok(null);
  const t = await getTranslations('jobCreate.errors');
  const fieldErrors = Object.fromEntries(
    Object.entries(issues).map(([field, issue]) => [field, t(issue.code, issue.params)]),
  );
  const onlyLimit = issues.orgId?.code === 'orgPostLimit' && Object.keys(issues).length === 1;
  return fail(
    onlyLimit ? 'ORG_POST_LIMIT' : 'VALIDATION_FAILED',
    tErrors(onlyLimit ? 'ORG_POST_LIMIT' : 'VALIDATION_FAILED'),
    fieldErrors,
  );
}

export async function saveJobDraft(draft: JobDraft): Promise<ActionResult<null>> {
  const checked = await guard(draft.orgId);
  if (checked.failure) return checked.failure;
  const today = new Date().toISOString().slice(0, 10);
  return toResult(
    validateJobDraft(draft, { mode: 'draft', today, org: checked.org }),
    checked.tErrors,
  );
}

export async function publishJob(draft: JobDraft): Promise<ActionResult<null>> {
  const checked = await guard(draft.orgId);
  if (checked.failure) return checked.failure;
  const today = new Date().toISOString().slice(0, 10);
  return toResult(
    validateJobDraft(draft, { mode: 'publish', today, org: checked.org }),
    checked.tErrors,
  );
}
