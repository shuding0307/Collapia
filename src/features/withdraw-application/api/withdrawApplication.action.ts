'use server';

import { getTranslations } from 'next-intl/server';

import { listMyApplications } from '@/entities/application/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

// 지원 취소 (API 3-6 withdrawApplication). 선정 전(지원 완료·검토 중)만 취소할 수 있다.
// 실제 계정은 withdraw_application RPC (상태 변경 + 이력 + 샘플 링크 삭제 예정일). 선정 전이 아니면 INVALID_TRANSITION.
export async function withdrawApplication(applicationId: string): Promise<ActionResult<null>> {
  const [t, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return fail('UNAUTHENTICATED', t('UNAUTHENTICATED'));
  if (viewer.role !== 'creator') return fail('FORBIDDEN', t('FORBIDDEN'));

  if (isUuid(viewer.id) && isUuid(applicationId)) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc('withdraw_application', {
      p_application_id: applicationId,
    });
    if (error) {
      const code: ErrorCode = (ERROR_CODES as readonly string[]).includes(error.message)
        ? (error.message as ErrorCode)
        : 'INTERNAL';
      return fail(code, t(code));
    }
    return ok(null);
  }

  const card = (await listMyApplications(viewer.id)).find(
    (item) => item.kind === 'application' && item.id === applicationId,
  );
  if (!card || card.kind !== 'application') return fail('NOT_FOUND', t('NOT_FOUND'));
  if (card.status !== 'applied' && card.status !== 'reviewing') {
    return fail('INVALID_TRANSITION', t('INVALID_TRANSITION'));
  }
  return ok(null);
}
