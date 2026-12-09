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
import { loadOpenJob } from './loadJobForm';

// 공고 임시저장·게시·게시 중 수정 (API 3-5 saveJobDraft, publishJob, updateJob). 게시는 publish_job RPC 가 필수 항목과 미인증 동시 게시 3개 제한을 DB 에서 다시 확인한다.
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

// 실제 로그인 계정이면 DB 에 저장하고, 미리보기 역할(가짜 id)은 검증까지만 하는 목업이다.
// 저장은 했는데 게시가 막힌 경우에도 임시저장된 공고 id 를 fieldErrors.jobId 로 알려서, 다음 저장이 새 공고를 또 만들지 않게 한다.
async function run(
  raw: JobDraft,
  jobId: string | null,
  mode: 'draft' | 'publish',
): Promise<ActionResult<JobSaved>> {
  const draft = { ...raw, languages: normalizeLanguages(raw.languages) };
  const checked = await guard(draft.orgId);
  if (checked.failure) return checked.failure;
  const today = new Date().toISOString().slice(0, 10);
  const issues = validateJobDraft(draft, { mode, today, org: checked.org });
  if (draft.jobType === 'canvas_ugc' && draft.questions.length > MAX_CUSTOM_QUESTIONS_CANVAS) {
    issues.questions = { code: 'tooMany', params: { max: MAX_CUSTOM_QUESTIONS_CANVAS } };
  }
  const invalid = await toResult(issues, checked.tErrors);
  if (!invalid.ok) return invalid;
  if (!isUuid(checked.viewer.id)) return ok({ jobId: null });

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

// 게시 중 공고 수정. 게시와 같은 필수 항목을 보되, 협업 조건 책임 체크와 미인증 동시 게시 한도는 게시할 때 이미 확인했다.
// 브랜드·유형·통화는 저장된 값을 쓰고, 지원자가 있으면 기존 질문은 저장된 그대로 두고 새 질문은 선택으로만 더한다 (DB 도 같은 규칙).
// 지원자에게 따로 알리지 않는다 (알림 목록에 없음, spec/notifications).
export async function updateOpenJob(raw: JobDraft, jobId: string): Promise<ActionResult<null>> {
  const tErrors = await getTranslations('errors');
  const viewer = await getViewer();
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'company' && viewer.role !== 'manager') {
    return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  }
  const stored = isUuid(jobId) && isUuid(viewer.id) ? await loadOpenJob(jobId) : null;
  if (!stored) return fail('NOT_FOUND', tErrors('NOT_FOUND'));

  const locked = new Set(stored.lockedQuestionIds);
  const draft: JobDraft = {
    ...raw,
    orgId: stored.draft.orgId,
    jobType: stored.draft.jobType,
    currency: stored.draft.currency,
    termsAck: true,
    languages: normalizeLanguages(raw.languages),
    questions:
      locked.size === 0
        ? raw.questions
        : [
            ...stored.draft.questions,
            ...raw.questions
              .filter((question) => !locked.has(question.id))
              .map((question) => ({ ...question, required: false })),
          ],
  };
  const today = new Date().toISOString().slice(0, 10);
  const issues = validateJobDraft(draft, { mode: 'publish', today, org: null });
  if (draft.jobType === 'canvas_ugc' && draft.questions.length > MAX_CUSTOM_QUESTIONS_CANVAS) {
    issues.questions = { code: 'tooMany', params: { max: MAX_CUSTOM_QUESTIONS_CANVAS } };
  }
  const invalid = await toResult(issues, tErrors);
  if (!invalid.ok) return invalid;

  const updated = await updateOpenJobDb(jobId, draft);
  if (updated.error) return fail(updated.error, tErrors(updated.error));
  return ok(null);
}
