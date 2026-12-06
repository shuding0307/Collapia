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
  // API, Next 내부 파일, 정적 파일(알려진 확장자)은 제외. 프로필 주소에 점(.)이 들어갈 수 있어서 "점이 있으면 제외"로 하지 않는다.
  matcher: [
    '/((?!api|_next|_vercel|.*\\.(?:ico|png|jpe?g|gif|webp|avif|svg|txt|xml|json|webmanifest|js|css|map|woff2?|mp4|webm|pdf)$).*)',
  ],
};
