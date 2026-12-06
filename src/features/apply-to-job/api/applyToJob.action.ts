'use server';

import { getLocale, getTranslations } from 'next-intl/server';

import { getMyApplicationForJob } from '@/entities/application';
import { getJobById } from '@/entities/job/server';
import { getViewer } from '@/entities/viewer';
import { redirect, type Locale } from '@/shared/i18n';
import { fail } from '@/shared/lib';

import type { ApplyFormState } from '../model/apply-form-state';
import {
  EMPTY_APPLICATION_INPUT,
  parseApplicationForm,
  validateApplication,
} from '../model/application-input';

// 지원서 제출 (API 3-6 applyToJob). 목업이라 저장은 하지 않고 검증까지만 한다.
// TODO(6단계): apply_to_job RPC (지원 + 샘플 + 답변 + 채팅방 생성) 를 부르고 revalidateTag 를 건다.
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
  const existing = await getMyApplicationForJob(job.id);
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

  redirect({ href: '/me/applications', locale: locale as Locale });
  return null;
}
