'use server';

import { getTranslations } from 'next-intl/server';

import { listOrgJobs } from '@/entities/job/server';
import { getOrganizationBySlug } from '@/entities/org/server';
import { getViewer } from '@/entities/viewer';
import { normalizeLanguages } from '@/shared/config/languages';
import { fail, isUuid, ok, type ActionResult } from '@/shared/lib';

import type { JobDraft, PostingOrg } from '../model/draft';
import { validateJobDraft, type Issues } from '../model/validate';

import {
  MAX_CUSTOM_QUESTIONS_CANVAS,
  publishJobDb,
  saveJobDraftDb,
  updateOpenJobDb,
} from './jobDb';

// 공고 임시저장·게시 (API 3-5 saveJobDraft, publishJob). 게시는 publish_job RPC 가 필수 항목과 미인증 동시 게시 3개 제한을 DB 에서 다시 확인한다.
// TODO(5단계 후반): revalidateTag — 공개 공고 페이지를 캐시하게 되면 건다.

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
  return { tErrors, org, viewer };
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

type JobSaved = { jobId: string | null };

// 실제 로그인 계정이면 DB 에 저장하고, 미리보기 역할(가짜 id)은 검증까지만 한다 (저장되지 않는다고 알려 준다).
// 저장은 했는데 게시가 막힌 경우에도 임시저장된 공고 id 를 fieldErrors.jobId 로 알려서, 다음 저장이 새 공고를 또 만들지 않게 한다.
async function run(
  raw: JobDraft,
  jobId: string | null,
  mode: 'draft' | 'publish' | 'update',
): Promise<ActionResult<JobSaved>> {
  // 게시한 공고 수정은 게시와 같은 필수 항목을 본다. 협업 계약 책임 동의는 게시할 때 받았고, 이미 게시 중이라 미인증 동시 게시 한도에도 걸리지 않는다.
  const isUpdate = mode === 'update';
  const draft = {
    ...raw,
    languages: normalizeLanguages(raw.languages),
    termsAck: isUpdate ? true : raw.termsAck,
  };
  const checked = await guard(draft.orgId);
  if (checked.failure) return checked.failure;
  const today = new Date().toISOString().slice(0, 10);
  const issues = validateJobDraft(draft, {
    mode: isUpdate ? 'publish' : mode,
    today,
    org: isUpdate ? null : checked.org,
  });
  if (draft.jobType === 'canvas_ugc' && draft.questions.length > MAX_CUSTOM_QUESTIONS_CANVAS) {
    issues.questions = { code: 'tooMany', params: { max: MAX_CUSTOM_QUESTIONS_CANVAS } };
  }
  const invalid = await toResult(issues, checked.tErrors);
  if (!invalid.ok) return invalid;
  // 미리보기 역할은 DB 에 아무것도 남기지 않는다. 성공처럼 보이면 공고가 어디 갔는지 헷갈려서 저장되지 않는다고 알려 준다.
  if (!isUuid(checked.viewer.id)) {
    const tStatus = await getTranslations('jobCreate.status');
    return fail('FORBIDDEN', tStatus('previewNotSaved'));
  }

  if (isUpdate) {
    if (!jobId) return fail('NOT_FOUND', checked.tErrors('NOT_FOUND'));
    const updated = await updateOpenJobDb(draft, jobId);
    if (updated.error) {
      // 그 사이 지원이 들어왔다면 왜 고칠 수 없는지 알려 준다
      const tStatus = await getTranslations('jobCreate.status');
      return fail(
        updated.error,
        updated.isLocked ? tStatus('editLocked') : checked.tErrors(updated.error),
      );
    }
    return ok({ jobId });
  }

  const saved = await saveJobDraftDb(draft, jobId);
  if (saved.error || !saved.jobId) {
    const code = saved.error ?? 'INTERNAL';
    return fail(code, checked.tErrors(code), saved.jobId ? { jobId: saved.jobId } : undefined);
  }
  if (mode === 'publish') {
    const published = await publishJobDb(saved.jobId);
    if (published.error) {
      return fail(published.error, checked.tErrors(published.error), { jobId: saved.jobId });
    }
  }
  return ok({ jobId: saved.jobId });
}

export async function saveJobDraft(
  draft: JobDraft,
  jobId: string | null,
): Promise<ActionResult<JobSaved>> {
  return run(draft, jobId, 'draft');
}

export async function publishJob(
  draft: JobDraft,
  jobId: string | null,
): Promise<ActionResult<JobSaved>> {
  return run(draft, jobId, 'publish');
}

// 게시한 공고 수정 (API 3-5 updateOpenJob). 지원이 하나라도 있으면 DB 가 거절한다.
export async function updateOpenJob(
  draft: JobDraft,
  jobId: string,
): Promise<ActionResult<JobSaved>> {
  return run(draft, jobId, 'update');
}
