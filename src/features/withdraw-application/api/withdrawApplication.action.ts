'use server';

import { getTranslations } from 'next-intl/server';

import { listMyApplications } from '@/entities/application';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

// 지원 취소 (API 3-6 withdrawApplication). 선정 전(지원 완료·검토 중)만 취소할 수 있다.
// TODO(6단계): withdraw_application RPC + 샘플 삭제 예정일 계산 + revalidateTag('job:{id}').
export async function withdrawApplication(applicationId: string): Promise<ActionResult<null>> {
  const [t, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return fail('UNAUTHENTICATED', t('UNAUTHENTICATED'));
  if (viewer.role !== 'creator') return fail('FORBIDDEN', t('FORBIDDEN'));

  const card = (await listMyApplications()).find(
    (item) => item.kind === 'application' && item.id === applicationId,
  );
  if (!card || card.kind !== 'application') return fail('NOT_FOUND', t('NOT_FOUND'));
  if (card.status !== 'applied' && card.status !== 'reviewing') {
    return fail('INVALID_TRANSITION', t('INVALID_TRANSITION'));
  }
  return ok(null);
}
