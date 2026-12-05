import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';

import { publicEnv } from '@/shared/config/env';
import type { Database } from '@/shared/types/database';

// 로그인 사용자 세션으로 접근하는 서버 클라이언트 (RLS 적용). 요청마다 새로 만든다.
// 쿠키를 읽으므로 이 클라이언트를 쓰는 화면은 요청마다 렌더링된다. 공개 캐시 화면은 public.ts 를 쓴다.
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server Component 에서는 쿠키를 쓸 수 없다. 세션 갱신은 proxy 가 맡는다.
          }
        },
      },
    },
  );
}
