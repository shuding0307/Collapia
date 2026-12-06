'use server';

import { getTranslations } from 'next-intl/server';

import { listMyApplications } from '@/entities/application/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { fail, isUuid, ok, type ActionResult } from '@/shared/lib';

// 받은 제안 거절 (API 3-6 respondToOffer, action=decline).
// 실제 계정은 decline_offer RPC (제안 상태 변경 + 보낸 사람에게 알림). 수락은 지원 화면에서 apply_to_job 에 제안 id 를 넘겨 처리한다.
export async function declineOffer(offerId: string): Promise<ActionResult<null>> {
  const [t, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return fail('UNAUTHENTICATED', t('UNAUTHENTICATED'));
  if (viewer.role !== 'creator') return fail('FORBIDDEN', t('FORBIDDEN'));

  if (isUuid(viewer.id) && isUuid(offerId)) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc('decline_offer', { p_offer_id: offerId });
    if (error) {
      return error.message === 'NOT_FOUND'
        ? fail('NOT_FOUND', t('NOT_FOUND'))
        : fail('INTERNAL', t('INTERNAL'));
    }
    return ok(null);
  }

  const card = (await listMyApplications(viewer.id)).find(
    (item) => item.kind === 'offer' && item.id === offerId,
  );
  return card ? ok(null) : fail('NOT_FOUND', t('NOT_FOUND'));
}
