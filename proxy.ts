import { createServerClient } from '@supabase/ssr';
import createMiddleware from 'next-intl/middleware';
import type { NextRequest } from 'next/server';

import { publicEnv } from '@/shared/config/env';
import { routing } from '@/shared/i18n/routing';

const handleI18n = createMiddleware(routing);

// 언어 판별·리다이렉트 (ADR-0016) 뒤에, 로그인 세션을 갱신해서 쿠키에 다시 싣는다 (Supabase SSR).
// 서버 컴포넌트는 쿠키를 쓸 수 없어서 만료가 가까운 세션은 여기서 새로 받아 둔다.
export default async function proxy(request: NextRequest) {
  const response = handleI18n(request);

  const supabase = createServerClient(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          for (const { name, value, options } of cookiesToSet) {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );
  await supabase.auth.getClaims();

  return response;
}

export const config = {
  // API, Next 내부 파일, 확장자가 있는 정적 파일은 제외
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
