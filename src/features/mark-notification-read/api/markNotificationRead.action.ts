'use server';

import { getTranslations } from 'next-intl/server';

import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { fail, isUuid, ok, type ActionResult } from '@/shared/lib';

// 알림 읽음 처리 (API 3-9 markNotificationRead · markAllNotificationsRead). 로그인한 본인 알림만 (RLS: 본인 행의 read_at 만 바꿀 수 있다).
export async function markNotificationRead(id: string): Promise<ActionResult<null>> {
  const [tErrors, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (id === '') return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'));
  if (!isUuid(id)) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', viewer.id)
    .is('read_at', null);
  return error ? fail('INTERNAL', tErrors('INTERNAL')) : ok(null);
}

export async function markAllNotificationsRead(): Promise<ActionResult<null>> {
  const [tErrors, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('user_id', viewer.id)
    .is('read_at', null);
  return error ? fail('INTERNAL', tErrors('INTERNAL')) : ok(null);
}
