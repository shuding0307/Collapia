'use server';

import { getTranslations } from 'next-intl/server';

import { listMyApplications } from '@/entities/application';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

// 받은 제안 거절 (API 3-6 respondToOffer, action=decline).
// TODO(6단계): decline_offer RPC. 수락은 지원 화면에서 apply_to_job 에 제안 id 를 넘겨 처리한다.
export async function declineOffer(offerId: string): Promise<ActionResult<null>> {
  const [t, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return fail('UNAUTHENTICATED', t('UNAUTHENTICATED'));
  if (viewer.role !== 'creator') return fail('FORBIDDEN', t('FORBIDDEN'));

  const card = (await listMyApplications()).find(
    (item) => item.kind === 'offer' && item.id === offerId,
  );
  return card ? ok(null) : fail('NOT_FOUND', t('NOT_FOUND'));
}
