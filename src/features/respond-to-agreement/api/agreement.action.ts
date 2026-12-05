'use server';

import { getTranslations } from 'next-intl/server';

import { getCreatorCollaboration, type CollaborationStage } from '@/entities/collaboration';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

// 표준 협업 조건에 동의·거절 (API 3-11 acceptAgreement · declineAgreement, policy/collaboration-agreement). 크리에이터 본인만, 동의 대기 중인 협업에만 할 수 있다.
// 동의하면 장기는 웜업, 단건은 활동 중으로 넘어간다. 거절하면 협업이 종료된다 (지원 상태는 "선정" 그대로).
// 목업이라 동의 기록(스냅샷·계정·시각)은 저장하지 않는다.
// TODO(6단계): accept_agreement / decline_agreement RPC (collaboration_agreements 행, 표준 조항 버전, 회사 알림), 7일 무응답 만료는 pg_cron.
async function authorize(collaborationId: string) {
  const [t, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return { error: fail('UNAUTHENTICATED', t('UNAUTHENTICATED')) };
  const handle = viewer.profileHref?.split('/').pop() ?? '';
  if (viewer.role !== 'creator') return { error: fail('FORBIDDEN', t('FORBIDDEN')) };
  const collaboration = await getCreatorCollaboration(collaborationId, handle);
  if (!collaboration) return { error: fail('NOT_FOUND', t('NOT_FOUND')) };
  return { error: null, collaboration, t };
}

export async function acceptAgreement(
  collaborationId: string,
  acknowledgedAds: boolean,
): Promise<ActionResult<{ stage: CollaborationStage }>> {
  const auth = await authorize(collaborationId);
  if (auth.error) return auth.error;
  const tAgreement = await getTranslations('myCollabs.agreement.errors');
  // 서버가 화면의 상태를 기억하지 못하는 목업이라, 처음 상태가 동의 대기였는지만 확인한다.
  if (auth.collaboration.agreement.status !== 'pending') {
    return fail('INVALID_TRANSITION', auth.t('INVALID_TRANSITION'));
  }
  if (!acknowledgedAds) {
    return fail('VALIDATION_FAILED', auth.t('VALIDATION_FAILED'), { adAck: tAgreement('adAck') });
  }
  return ok({ stage: auth.collaboration.form === 'long' ? 'warmup' : 'active' });
}

export async function declineAgreement(collaborationId: string): Promise<ActionResult<null>> {
  const auth = await authorize(collaborationId);
  if (auth.error) return auth.error;
  if (auth.collaboration.agreement.status !== 'pending') {
    return fail('INVALID_TRANSITION', auth.t('INVALID_TRANSITION'));
  }
  return ok(null);
}
