'use server';

import { getTranslations } from 'next-intl/server';

import type { CollaborationStage } from '@/entities/collaboration';
import { getCreatorCollaboration } from '@/entities/collaboration/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

// 표준 협업 조건에 동의·거절 (API 3-11 acceptAgreement · declineAgreement, policy/collaboration-agreement). 크리에이터 본인만, 동의 대기 중인 협업에만 할 수 있다.
// 동의하면 장기는 웜업, 단건은 활동 중으로 넘어간다. 거절하면 협업이 종료된다 (지원 상태는 "선정" 그대로).
// 실제 협업(uuid)은 accept_agreement / decline_agreement RPC (동의 기록, 단계 변경, 회사 알림). 목업 협업(c-101 …)은 저장하지 않는다.
async function authorize(collaborationId: string) {
  const [t, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return { error: fail('UNAUTHENTICATED', t('UNAUTHENTICATED')) };
  if (viewer.role !== 'creator') return { error: fail('FORBIDDEN', t('FORBIDDEN')) };
  const collaboration = await getCreatorCollaboration(collaborationId, {
    id: viewer.id,
    handle: viewer.profileHref?.split('/').pop() ?? '',
  });
  if (!collaboration) return { error: fail('NOT_FOUND', t('NOT_FOUND')) };
  if (collaboration.agreement.status !== 'pending') {
    return { error: fail('INVALID_TRANSITION', t('INVALID_TRANSITION')) };
  }
  return { error: null, collaboration, t };
}

// 동의를 기다리는 처음 조건서에 RPC 를 부른다. 성공하면 RPC 의 반환값을 돌려준다.
async function respond(
  collaborationId: string,
  rpc: 'accept_agreement' | 'decline_agreement',
  t: Awaited<ReturnType<typeof getTranslations<'errors'>>>,
) {
  const supabase = await createSupabaseServerClient();
  const { data: agreement } = await supabase
    .from('collaboration_agreements')
    .select('id')
    .eq('collaboration_id', collaborationId)
    .is('base_id', null)
    .eq('status', 'pending')
    .maybeSingle();
  if (!agreement) return { error: fail('INVALID_TRANSITION', t('INVALID_TRANSITION')) };

  const { data, error } = await supabase.rpc(rpc, { p_agreement_id: agreement.id });
  if (error) {
    const code: ErrorCode = (ERROR_CODES as readonly string[]).includes(error.message)
      ? (error.message as ErrorCode)
      : 'INTERNAL';
    return { error: fail(code, t(code)) };
  }
  return { error: null, data: data as unknown };
}

export async function acceptAgreement(
  collaborationId: string,
): Promise<ActionResult<{ stage: CollaborationStage }>> {
  const auth = await authorize(collaborationId);
  if (auth.error) return auth.error;
  if (!isUuid(collaborationId)) {
    return ok({ stage: auth.collaboration.form === 'long' ? 'warmup' : 'active' });
  }
  const result = await respond(collaborationId, 'accept_agreement', auth.t);
  if (result.error) return result.error;
  return ok({ stage: result.data as CollaborationStage });
}

export async function declineAgreement(collaborationId: string): Promise<ActionResult<null>> {
  const auth = await authorize(collaborationId);
  if (auth.error) return auth.error;
  if (isUuid(collaborationId)) {
    const result = await respond(collaborationId, 'decline_agreement', auth.t);
    if (result.error) return result.error;
  }
  return ok(null);
}
