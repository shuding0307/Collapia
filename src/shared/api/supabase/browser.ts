import { createBrowserClient } from '@supabase/ssr';

import { publicEnv } from '@/shared/config/env';
import type { Database } from '@/shared/types/database';

// Client Component 전용 (Realtime 구독, Storage 직접 업로드). 쓰기는 Server Action 으로만 한다 (API 0장).
export function createSupabaseBrowserClient() {
  return createBrowserClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}

// Realtime 구독 전에 로그인 세션의 토큰을 넣는다. 토큰 없이 구독하면 RLS 에 막혀 아무 이벤트도 오지 않는다.
// 토큰이 갱신되면 supabase-js 가 Realtime 토큰도 바꿔 준다 (TOKEN_REFRESHED).
export async function authorizeRealtime(supabase: ReturnType<typeof createSupabaseBrowserClient>) {
  const { data } = await supabase.auth.getSession();
  await supabase.realtime.setAuth(data.session?.access_token ?? null);
}
