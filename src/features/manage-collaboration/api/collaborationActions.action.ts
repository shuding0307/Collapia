'use server';

import { getTranslations } from 'next-intl/server';

import type { Collaboration, CollaborationStage, StepStatus } from '@/entities/collaboration';
import { getBrandCollaboration } from '@/entities/collaboration/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

import { REVISION_REASON_MAX } from '../model/limits';

// 협업 관리 (API 3-11 reviewWarmupStep · startActivity · endCollaboration). 그 브랜드에 연결된 회사·매니저 누구나 할 수 있고, 누가 했는지 기록된다.
// 실제 협업(uuid)은 협업을 읽지 않고 RPC 가 권한·단계를 DB 값으로 검사한다 (처리자 기록, 크리에이터 알림, 종료 때 후기 요청 알림).
// 목업 협업은 목업에서 찾아 화면이 넘긴 상태로 검사하고 저장하지 않는다.
async function authorize(collaborationId: string) {
  const [t, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return { error: fail('UNAUTHENTICATED', t('UNAUTHENTICATED')) } as const;
  if (viewer.role !== 'company' && viewer.role !== 'manager') {
    return { error: fail('FORBIDDEN', t('FORBIDDEN')) } as const;
  }
  if (isUuid(collaborationId)) return { error: null, collaboration: null, t } as const;
  const collaboration = await getBrandCollaboration(collaborationId, {
    id: viewer.id,
    orgSlugs: viewer.orgs.map((org) => org.slug),
  });
  if (!collaboration) return { error: fail('NOT_FOUND', t('NOT_FOUND')) } as const;
  return { error: null, collaboration, t } as const;
}

function errorCodeOf(message: string): ErrorCode {
  return (ERROR_CODES as readonly string[]).includes(message) ? (message as ErrorCode) : 'INTERNAL';
}

// RPC 를 부르고 실패하면 오류 코드를 화면 문구로 바꾼다
async function callRpc(
  call: (
    supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  ) => PromiseLike<{ error: { message: string } | null }>,
  t: Awaited<ReturnType<typeof getTranslations<'errors'>>>,
) {
  const { error } = await call(await createSupabaseServerClient());
  if (!error) return null;
  const code = errorCodeOf(error.message);
  return fail(code, t(code));
}

function isSubmittedStep(collaboration: Collaboration, stepId: string) {
  return collaboration.steps.find((item) => item.id === stepId)?.status === 'submitted';
}

export async function approveStep(
  collaborationId: string,
  stepId: string,
): Promise<ActionResult<{ status: StepStatus }>> {
  const auth = await authorize(collaborationId);
  if (auth.error) return auth.error;
  const { collaboration, t } = auth;
  if (collaboration) {
    if (!isSubmittedStep(collaboration, stepId)) {
      return fail('INVALID_TRANSITION', t('INVALID_TRANSITION'));
    }
  } else {
    const failed = await callRpc(
      (supabase) => supabase.rpc('review_warmup_step', { p_step_id: stepId, p_approve: true }),
      t,
    );
    if (failed) return failed;
  }
  return ok({ status: 'approved' });
}

// 보완 요청은 사유가 필수다. 크리에이터가 다시 내면 "확인 대기"로 돌아간다.
export async function requestRevision(
  collaborationId: string,
  stepId: string,
  reason: string,
): Promise<ActionResult<{ status: StepStatus; reason: string }>> {
  const auth = await authorize(collaborationId);
  if (auth.error) return auth.error;
  const { collaboration, t: tErrors } = auth;
  const t = await getTranslations('collabs.errors');
  if (collaboration && !isSubmittedStep(collaboration, stepId)) {
    return fail('INVALID_TRANSITION', tErrors('INVALID_TRANSITION'));
  }
  const text = reason.trim();
  if (text === '') {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { reason: t('reasonRequired') });
  }
  if (text.length > REVISION_REASON_MAX) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      reason: t('reasonTooLong', { max: REVISION_REASON_MAX }),
    });
  }
  if (!collaboration) {
    const failed = await callRpc(
      (supabase) =>
        supabase.rpc('review_warmup_step', {
          p_step_id: stepId,
          p_approve: false,
          p_review_note: text,
        }),
      tErrors,
    );
    if (failed) return failed;
  }
  return ok({ status: 'revision', reason: text });
}

// 모든 단계가 승인돼야 활동을 시작할 수 있다 (장기 협업만).
// 목업은 서버가 화면에서 한 승인을 기억하지 못해서 지금 단계 상태를 받아 검사한다. 실제 협업은 RPC 가 DB 의 단계 상태로 검사한다.
export async function startActivity(
  collaborationId: string,
  stepStatuses: StepStatus[],
): Promise<ActionResult<null>> {
  const auth = await authorize(collaborationId);
  if (auth.error) return auth.error;
  const { collaboration, t } = auth;
  if (collaboration) {
    const isReady =
      collaboration.form === 'long' &&
      stepStatuses.length > 0 &&
      stepStatuses.every((status) => status === 'approved');
    if (!isReady) return fail('INVALID_TRANSITION', t('INVALID_TRANSITION'));
    return ok(null);
  }
  const failed = await callRpc(
    (supabase) => supabase.rpc('activate_collaboration', { p_collaboration_id: collaborationId }),
    t,
  );
  return failed ?? ok(null);
}

// 종료된 협업은 다시 열 수 없다. 다시 함께하려면 새 공고로 진행한다.
// 목업은 지금 단계를 받아 검사한다. 실제 협업은 RPC 가 DB 의 단계로 검사한다.
export async function endCollaboration(
  collaborationId: string,
  currentStage: CollaborationStage,
): Promise<ActionResult<null>> {
  const auth = await authorize(collaborationId);
  if (auth.error) return auth.error;
  const { collaboration, t } = auth;
  if (collaboration) {
    if (currentStage !== 'active') return fail('INVALID_TRANSITION', t('INVALID_TRANSITION'));
    return ok(null);
  }
  const failed = await callRpc(
    (supabase) => supabase.rpc('end_collaboration', { p_collaboration_id: collaborationId }),
    t,
  );
  return failed ?? ok(null);
}
