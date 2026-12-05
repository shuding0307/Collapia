import { createClient } from '@supabase/supabase-js';

import { publicEnv } from '@/shared/config/env';
import type { Database } from '@/shared/types/database';

// 쿠키를 읽지 않는 익명 클라이언트. 공개 캐시 화면(공고 상세, 브랜드 페이지 등)에서 공개 데이터만 읽는다.
// 쿠키를 읽으면 화면 전체가 요청마다 렌더링돼 캐시가 깨진다 (ARCHITECTURE 4-1장).
export function createSupabasePublicClient() {
  return createClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}
