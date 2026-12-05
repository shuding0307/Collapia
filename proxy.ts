import createMiddleware from 'next-intl/middleware';

import { routing } from '@/shared/i18n/routing';

// 언어 판별·리다이렉트 (ADR-0016). 로그인 세션 갱신은 3단계에서 여기에 합친다.
export default createMiddleware(routing);

export const config = {
  // API, Next 내부 파일, 확장자가 있는 정적 파일은 제외
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
