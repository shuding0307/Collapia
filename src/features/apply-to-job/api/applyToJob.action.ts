'use server';

import { getLocale, getTranslations } from 'next-intl/server';

import { getMyApplicationForJob } from '@/entities/application/server';
import { getJobById } from '@/entities/job/server';
import { getViewer } from '@/entities/viewer';
import { redirect, type Locale } from '@/shared/i18n';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, isUuid, type ErrorCode } from '@/shared/lib';

import type { ApplyFormState } from '../model/apply-form-state';
import {
  ANSWER_FIELD_PREFIX,
  EMPTY_APPLICATION_INPUT,
  parseApplicationForm,
  toRpcAnswers,
  validateApplication,
  type RawQuestion,
} from '../model/application-input';

// 지원서 제출 (API 3-6 applyToJob). 실제 계정·실제 공고는 apply_to_job RPC 가 지원 + 첨부 + 샘플 + 답변 + 상태 이력 + 알림을 한 번에 저장하고 (지원은 채팅방을 열지 않는다, ADR-0020),
// 미리보기 역할·목업 공고는 검증까지만 하는 목업이다.
// TODO(5단계 후반): 공개 공고 페이지를 캐시하게 되면 revalidateTag.
export async function applyToJob(
  _previous: ApplyFormState,
  formData: FormData,
): Promise<ApplyFormState> {
  const [tErrors, t, locale] = await Promise.all([
    getTranslations('errors'),
    getTranslations('apply.errors'),
    getLocale(),
  ]);
  const failure = (error: Parameters<typeof fail>[0], values = EMPTY_APPLICATION_INPUT) => {
    const result = fail(error, tErrors(error));
    return { ...result, values } as NonNullable<ApplyFormState>;
  };

  const jobId = formData.get('jobId');
  const viewer = await getViewer();
  if (!viewer) return failure('UNAUTHENTICATED');
  if (viewer.role !== 'creator') return failure('FORBIDDEN');

  const job = typeof jobId === 'string' ? await getJobById(jobId) : null;
  if (!job) return failure('NOT_FOUND');

  const input = parseApplicationForm(formData, job.questions);
  if (job.status !== 'open') return failure('JOB_CLOSED', input);

  // 진행 중이거나 불합격한 지원이 있으면 다시 지원할 수 없다 (취소·만료는 가능).
  const existing = await getMyApplicationForJob(viewer.id, job.id);
  if (existing && ['applied', 'reviewing', 'selected', 'rejected'].includes(existing.status)) {
    return failure('CONFLICT', input);
  }

  const errors = validateApplication(job, input);
  if (Object.keys(errors).length > 0) {
    const fieldErrors = Object.fromEntries(
      Object.entries(errors).map(([field, code]) => [field, t(code)]),
    );
    return {
      ...fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), fieldErrors),
      values: input,
    } as NonNullable<ApplyFormState>;
  }

  if (isUuid(viewer.id) && isUuid(job.id)) {
    const supabase = await createSupabaseServerClient();
    const { data: questions } = await supabase
      .from('job_questions')
      .select('id, kind, options')
      .eq('job_id', job.id);
    const { error } = await supabase.rpc('apply_to_job', {
      p_job_id: job.id,
      p_portfolio_item_ids: input.portfolioIds,
      p_sample_urls: input.sampleUrl ? [input.sampleUrl] : [],
      p_answers: toRpcAnswers((questions ?? []) as unknown as RawQuestion[], input.answers),
      p_cover_note: input.message || undefined,
    });
    if (error) {
      if (error.message === 'VALIDATION_FAILED') {
        // 검사에 걸린 칸을 알려 준다 (details: sample_urls · portfolio_item_ids · answer:{질문 id})
        const detail = error.details ?? '';
        const field = detail.startsWith('answer:')
          ? `${ANSWER_FIELD_PREFIX}${detail.slice('answer:'.length)}`
          : detail === 'sample_urls'
            ? 'sampleUrl'
            : detail === 'portfolio_item_ids'
              ? 'portfolio'
              : null;
        const code = detail.startsWith('answer:') ? 'answerInvalid' : 'sampleInvalid';
        return {
          ...fail(
            'VALIDATION_FAILED',
            tErrors('VALIDATION_FAILED'),
            field ? { [field]: t(code) } : undefined,
          ),
          values: input,
        } as NonNullable<ApplyFormState>;
      }
      const code: ErrorCode = (ERROR_CODES as readonly string[]).includes(error.message)
        ? (error.message as ErrorCode)
        : 'INTERNAL';
      return failure(code, input);
    }
  }

  redirect({ href: '/me/applications', locale: locale as Locale });
  return null;
}
