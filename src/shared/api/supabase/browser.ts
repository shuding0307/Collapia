import { createBrowserClient } from '@supabase/ssr';

import { publicEnv } from '@/shared/config/env';

// Client Component 전용 (Realtime 구독, Storage 직접 업로드). 쓰기는 Server Action 으로만 한다 (API 0장).
export function createSupabaseBrowserClient() {
  return createBrowserClient(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}
