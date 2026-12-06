'use server';

import { getTranslations } from 'next-intl/server';

import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

// 알림 읽음 처리 (API 3-9 markNotificationRead · markAllNotificationsRead). 로그인한 본인 알림만. 목업이라 저장하지 않는다.
// TODO(9단계 알림): notifications.read_at 갱신 (본인 행만, RLS) + 안 읽은 수 갱신.
export async function markNotificationRead(id: string): Promise<ActionResult<null>> {
  const [tErrors, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (id === '') return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'));
  return ok(null);
}

export async function markAllNotificationsRead(): Promise<ActionResult<null>> {
  const [tErrors, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  return ok(null);
}
