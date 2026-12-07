'use server';

import { getTranslations } from 'next-intl/server';

import {
  getCollaborationById,
  type Collaboration,
  type CollaborationStage,
  type StepStatus,
} from '@/entities/collaboration';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

import { REVISION_REASON_MAX } from '../model/limits';

// 협업 관리 (API 3-11 reviewWarmupStep · startActivity · endCollaboration). 그 브랜드에 연결된 회사·매니저 누구나 할 수 있고, 누가 했는지 기록된다.
// 목업이라 저장·알림은 하지 않는다.
// TODO(6단계): review_warmup_step / start_activity / end_collaboration RPC (처리자 기록, 크리에이터 알림, 종료 때 후기 알림).
async function authorize(collaborationId: string) {
  const [t, viewer, collaboration] = await Promise.all([
    getTranslations('errors'),
    getViewer(),
    getCollaborationById(collaborationId),
  ]);
  if (!viewer) return { error: fail('UNAUTHENTICATED', t('UNAUTHENTICATED')) };
  if (viewer.role !== 'company' && viewer.role !== 'manager') {
    return { error: fail('FORBIDDEN', t('FORBIDDEN')) };
  }
  if (!collaboration) return { error: fail('NOT_FOUND', t('NOT_FOUND')) };
  if (!viewer.orgs.some((org) => org.slug === collaboration.org.slug)) {
    return { error: fail('FORBIDDEN', t('FORBIDDEN')) };
  }
  return { error: null, collaboration, viewer };
}

function findSubmittedStep(collaboration: Collaboration, stepId: string) {
  const step = collaboration.steps.find((item) => item.id === stepId);
  return step?.status === 'submitted' ? step : null;
}

export async function approveStep(
  collaborationId: string,
  stepId: string,
): Promise<ActionResult<{ status: StepStatus }>> {
  const auth = await authorize(collaborationId);
  if (auth.error) return auth.error;
  const t = await getTranslations('errors');
  if (!findSubmittedStep(auth.collaboration, stepId)) {
    return fail('INVALID_TRANSITION', t('INVALID_TRANSITION'));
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
  const [tErrors, t] = await Promise.all([
    getTranslations('errors'),
    getTranslations('collabs.errors'),
  ]);
  if (!findSubmittedStep(auth.collaboration, stepId)) {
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
  return ok({ status: 'revision', reason: text });
}

// 모든 단계가 승인돼야 활동을 시작할 수 있다.
// 목업은 서버가 화면에서 한 승인을 기억하지 못해서 지금 단계 상태를 받아 검사한다. TODO(6단계): DB 의 단계 상태로 검사한다.
export async function startActivity(
  collaborationId: string,
  stepStatuses: StepStatus[],
): Promise<ActionResult<null>> {
  const auth = await authorize(collaborationId);
  if (auth.error) return auth.error;
  const t = await getTranslations('errors');
  const isReady =
    auth.collaboration.form === 'long' &&
    stepStatuses.length > 0 &&
    stepStatuses.every((status) => status === 'approved');
  if (!isReady) return fail('INVALID_TRANSITION', t('INVALID_TRANSITION'));
  return ok(null);
}

// 종료된 협업은 다시 열 수 없다. 다시 함께하려면 새 공고로 진행한다.
// 목업은 지금 단계를 받아 검사한다. TODO(6단계): DB 의 단계로 검사한다.
export async function endCollaboration(
  collaborationId: string,
  currentStage: CollaborationStage,
): Promise<ActionResult<null>> {
  const auth = await authorize(collaborationId);
  if (auth.error) return auth.error;
  const t = await getTranslations('errors');
  if (currentStage !== 'active') {
    return fail('INVALID_TRANSITION', t('INVALID_TRANSITION'));
  }
  return ok(null);
}
