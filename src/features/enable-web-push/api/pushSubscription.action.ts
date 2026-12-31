'use server';

import { getTranslations } from 'next-intl/server';
import { headers } from 'next/headers';

import { getViewer } from '@/entities/viewer';
import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { fail, ok, type ActionResult } from '@/shared/lib';

export interface PushSubscriptionInput {
  endpoint: string;
  p256dh: string;
  auth: string;
}

// 이 기기의 푸시 구독을 저장한다 (push_subscriptions). 로그인한 본인 것만.
// 같은 기기(endpoint)를 다른 계정이 쓰고 있었으면 지금 로그인한 계정으로 옮긴다 (기기를 같이 쓰는 경우).
// RLS 로는 남의 행을 바꿀 수 없어서 service role 로 한다 (로그인과 입력 검사를 먼저 확인한다).
export async function savePushSubscription(
  input: PushSubscriptionInput,
): Promise<ActionResult<null>> {
  const [tErrors, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  const isValid =
    typeof input.endpoint === 'string' &&
    input.endpoint.startsWith('https://') &&
    input.endpoint.length <= 2048 &&
    typeof input.p256dh === 'string' &&
    input.p256dh.length > 0 &&
    input.p256dh.length <= 256 &&
    typeof input.auth === 'string' &&
    input.auth.length > 0 &&
    input.auth.length <= 64;
  if (!isValid) return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'));

  const userAgent = (await headers()).get('user-agent')?.slice(0, 500) ?? null;
  const { error } = await createSupabaseAdminClient()
    .from('push_subscriptions')
    .upsert(
      {
        user_id: viewer.id,
        endpoint: input.endpoint,
        keys: { p256dh: input.p256dh, auth: input.auth },
        user_agent: userAgent,
      },
      { onConflict: 'endpoint' },
    );
  return error ? fail('INTERNAL', tErrors('INTERNAL')) : ok(null);
}

// 이 기기의 푸시 구독을 지운다 (내 구독만, RLS).
export async function removePushSubscription(endpoint: string): Promise<ActionResult<null>> {
  const [tErrors, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (typeof endpoint !== 'string' || endpoint === '') {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'));
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('push_subscriptions')
    .delete()
    .eq('endpoint', endpoint)
    .eq('user_id', viewer.id);
  return error ? fail('INTERNAL', tErrors('INTERNAL')) : ok(null);
}
