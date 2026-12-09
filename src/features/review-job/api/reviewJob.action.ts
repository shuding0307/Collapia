'use server';

import { getTranslations } from 'next-intl/server';

import {
  ADMIN_MOCK_TODAY,
  JOB_ACTION_MESSAGE_MAX,
  statusAfterUnhide,
  type AdminJobStatus,
} from '@/entities/admin';
import { getAdminJob } from '@/entities/admin/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

function errorCodeOf(message: string): ErrorCode {
  return (ERROR_CODES as readonly string[]).includes(message) ? (message as ErrorCode) : 'INTERNAL';
}

function seoulToday() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

// 화면의 처리 → moderate_job 의 action
const ACTIONS = {
  clear: 'clear',
  requestEdit: 'request_edit',
  hide: 'hide',
  unhide: 'unhide',
  delete: 'delete',
} as const;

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

// 공고 처리 (API 3-9 moderateJob). 관리자만. 숨기면 검색·상세에서 빠지고 지원자에게는 "공고가 내려갔어요" 알림이 간다. 모든 처리는 감사 로그에 남는다.
// 실제 공고는 moderate_job RPC (DB 상태로 전이 검사, 숨김·해제·삭제, 등록자·지원자 알림, audit_logs).
// 목업 공고는 저장하지 않아서 화면이 보고 있는 현재 상태(initialFrom)로 전이를 검사한다.
export async function reviewJob(
  jobId: string,
  initialFrom: JobReviewState,
  input: JobReviewInput,
): Promise<ActionResult<JobReviewResult>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('adminJobs.review.errors'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'admin') return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  const job = await getAdminJob(jobId);
  if (!job) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  const isReal = isUuid(jobId);
  // 실제 공고는 DB 의 현재 상태로 검사한다
  const from: JobReviewState = isReal
    ? {
        status: job.status,
        hasFlags: job.reviewFlags.length > 0,
        isEditRequested: job.isEditRequested,
      }
    : initialFrom;
  const today = isReal ? seoulToday() : ADMIN_MOCK_TODAY;

  // 실제 공고면 RPC 로 저장하고, 목업이면 결과만 돌려준다
  async function commit(result: JobReviewResult, note: string | null) {
    if (isReal) {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase.rpc('moderate_job', {
        p_job_id: jobId,
        p_action: ACTIONS[input.kind],
        p_message: note ?? undefined,
      });
      if (error) {
        const code = errorCodeOf(error.message);
        if (code !== 'INVALID_TRANSITION') return fail(code, tErrors(code));
        return fail(code, error.details === 'collaboration' ? t('hasCollaboration') : t('closed'));
      }
    }
    return ok(result);
  }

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
    return commit(
      {
        status: from.status,
        hasFlags: false,
        isEditRequested: from.isEditRequested,
        message: null,
        decidedOn: today,
      },
      null,
    );
  }
  if (input.kind === 'unhide') {
    return commit(
      {
        status: statusAfterUnhide(job, today),
        hasFlags: from.hasFlags,
        isEditRequested: false,
        message: null,
        decidedOn: today,
      },
      null,
    );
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
    return commit(
      {
        status: from.status,
        hasFlags: from.hasFlags,
        isEditRequested: true,
        message,
        decidedOn: today,
      },
      message,
    );
  }
  return commit(
    {
      status: input.kind === 'hide' ? 'hidden' : 'deleted',
      hasFlags: false,
      isEditRequested: false,
      message,
      decidedOn: today,
    },
    message,
  );
}
