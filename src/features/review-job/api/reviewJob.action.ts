'use server';

import { getTranslations } from 'next-intl/server';

import {
  ADMIN_MOCK_TODAY,
  JOB_ACTION_MESSAGE_MAX,
  listAdminJobs,
  statusAfterUnhide,
  type AdminJobStatus,
} from '@/entities/admin';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

export type JobReviewInput =
  | { kind: 'clear' }
  | { kind: 'requestEdit'; message: string }
  | { kind: 'hide'; message: string }
  | { kind: 'unhide' }
  | { kind: 'delete'; message: string };

export interface JobReviewResult {
  status: AdminJobStatus | 'deleted';
  hasFlags: boolean;
  isEditRequested: boolean;
  message: string | null;
  decidedOn: string;
}

export interface JobReviewState {
  status: AdminJobStatus;
  hasFlags: boolean;
  isEditRequested: boolean;
}

// 공고 처리 (API 3-9 moderateJob). 관리자만. 목업이라 저장·알림은 하지 않고, 화면이 들고 있는 현재 상태(from)로 전이를 검사한다.
// 숨기면 검색·상세에서 빠지고 지원자에게는 "공고가 내려갔어요" 알림이 간다. 모든 처리는 감사 로그에 남는다.
// TODO(6단계): moderate_job RPC (상태 전이 + 등록자·지원자 알림 + audit_logs).
export async function reviewJob(
  jobId: string,
  from: JobReviewState,
  input: JobReviewInput,
): Promise<ActionResult<JobReviewResult>> {
  const [tErrors, t, viewer, jobs] = await Promise.all([
    getTranslations('errors'),
    getTranslations('adminJobs.review.errors'),
    getViewer(),
    listAdminJobs(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'admin') return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  const job = jobs.find((item) => item.id === jobId);
  if (!job) return fail('NOT_FOUND', tErrors('NOT_FOUND'));

  const isPublished = from.status === 'open' || from.status === 'closed';
  const allowed =
    from.status !== 'draft' &&
    (input.kind === 'clear'
      ? isPublished && from.hasFlags
      : input.kind === 'unhide'
        ? from.status === 'hidden'
        : input.kind === 'delete'
          ? true
          : isPublished);
  if (!allowed) return fail('INVALID_TRANSITION', t('closed'));

  if (input.kind === 'clear') {
    return ok({
      status: from.status,
      hasFlags: false,
      isEditRequested: from.isEditRequested,
      message: null,
      decidedOn: ADMIN_MOCK_TODAY,
    });
  }
  if (input.kind === 'unhide') {
    return ok({
      status: statusAfterUnhide(job),
      hasFlags: from.hasFlags,
      isEditRequested: false,
      message: null,
      decidedOn: ADMIN_MOCK_TODAY,
    });
  }

  const message = input.message.trim();
  if (message === '') {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      message: t('messageRequired'),
    });
  }
  if (message.length > JOB_ACTION_MESSAGE_MAX) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      message: t('messageTooLong', { max: JOB_ACTION_MESSAGE_MAX }),
    });
  }
  if (input.kind === 'requestEdit') {
    return ok({
      status: from.status,
      hasFlags: from.hasFlags,
      isEditRequested: true,
      message,
      decidedOn: ADMIN_MOCK_TODAY,
    });
  }
  return ok({
    status: input.kind === 'hide' ? 'hidden' : 'deleted',
    hasFlags: false,
    isEditRequested: false,
    message,
    decidedOn: ADMIN_MOCK_TODAY,
  });
}
