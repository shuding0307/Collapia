import 'server-only';

import { createClient } from '@supabase/supabase-js';

import { publicEnv } from '@/shared/config/env';
import type { Database } from '@/shared/types/database';
import { serverEnv } from '@/shared/config/server-env';

// service role: RLS 를 건너뛴다. 관리자 승인·시스템 작업에만 쓰고, 쓸 때는 PR 에 이유를 적는다 (SECURITY 3장).
export function createSupabaseAdminClient() {
  return createClient<Database>(publicEnv.NEXT_PUBLIC_SUPABASE_URL, serverEnv.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
