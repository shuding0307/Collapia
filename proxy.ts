import { createServerClient } from '@supabase/ssr';
import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';

import { publicEnv } from '@/shared/config/env';
import { isGuestPathAllowed } from '@/shared/config/guest-access';
import { IS_PREVIEW_ROLE_ENABLED, PREVIEW_ROLE_COOKIE } from '@/shared/config/preview-role';
import { isPrelaunchMode, isPrelaunchPathAllowed } from '@/shared/config/prelaunch';
import { splitLocalePath } from '@/shared/i18n/locale-path';
import { routing } from '@/shared/i18n/routing';
import { loginHref } from '@/shared/lib/login-href';

const handleI18n = createMiddleware(routing);

// 사전 신청 모드에서 열지 않은 화면이면, 그 언어의 랜딩 주소를 돌려준다. 열어 둔 화면이면 null.
function prelaunchRedirectPath(pathname: string): string | null {
  const { locale, path } = splitLocalePath(pathname);
  if (isPrelaunchPathAllowed(path)) return null;
  return locale && locale !== routing.defaultLocale ? `/${locale}` : '/';
}

// 로그인하지 않은 사람에게 열지 않은 화면이면, 보던 주소로 돌아오는 로그인 주소를 돌려준다. 열어 둔 화면이면 null.
function guestRedirectPath({ pathname, search }: URL): string | null {
  const { locale, path } = splitLocalePath(pathname);
  if (isGuestPathAllowed(path)) return null;
  const prefix = locale && locale !== routing.defaultLocale ? `/${locale}` : '';
  return `${prefix}${loginHref(`${path}${search}`)}`;
}

// 로컬·Preview 에서는 세션이 없으면 미리보기 역할이 로그인한 사람을 대신한다 (getViewer 와 같은 기준, 기본은 크리에이터).
function hasPreviewViewer(request: NextRequest) {
  if (!IS_PREVIEW_ROLE_ENABLED) return false;
  return request.cookies.get(PREVIEW_ROLE_COOKIE)?.value !== 'guest';
}

// 언어 판별·리다이렉트 (ADR-0016) 뒤에, 로그인 세션을 갱신해서 쿠키에 다시 싣는다 (Supabase SSR).
// 서버 컴포넌트는 쿠키를 쓸 수 없어서 만료가 가까운 세션은 여기서 새로 받아 둔다.
// 사전 신청 모드(NEXT_PUBLIC_PRELAUNCH_MODE)이면 랜딩 · 사전 신청 폼 밖의 화면은 랜딩으로 보낸다 (307).
// 로그인하지 않은 사람은 열어 둔 화면(guest-access) 밖에서 로그인으로 보낸다. 데이터 권한은 여기가 아니라 각 조회·액션과 RLS 가 지킨다.
export default async function proxy(request: NextRequest) {
  if (isPrelaunchMode()) {
    const target = prelaunchRedirectPath(request.nextUrl.pathname);
    if (target) return NextResponse.redirect(new URL(target, request.url), 307);
  }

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
  const { data } = await supabase.auth.getClaims();

  const isPageRequest = request.method === 'GET' || request.method === 'HEAD';
  // 언어 리다이렉트가 먼저다. 옮겨 간 주소로 다시 들어올 때 확인한다.
  if (isPageRequest && !response.headers.has('location')) {
    const isGuest = !data?.claims?.sub && !hasPreviewViewer(request);
    const target = isGuest ? guestRedirectPath(request.nextUrl) : null;
    if (target) {
      const redirect = NextResponse.redirect(new URL(target, request.url), 307);
      response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
      return redirect;
    }
  }

  return response;
}

export const config = {
  // API, Next 내부 파일, 정적 파일(알려진 확장자)은 제외. 프로필 주소에 점(.)이 들어갈 수 있어서 "점이 있으면 제외"로 하지 않는다.
  matcher: [
    '/((?!api|_next|_vercel|.*\\.(?:ico|png|jpe?g|gif|webp|avif|svg|txt|xml|json|webmanifest|js|css|map|woff2?|mp4|webm|pdf)$).*)',
  ],
};
