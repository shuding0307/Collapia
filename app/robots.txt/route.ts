import { launchRobotsTxt, prelaunchRobotsTxt } from '@/shared/lib';
import { routing } from '@/shared/i18n';

// 사전 신청 모드에서는 랜딩 · 사전 신청 폼만 허용하고, 출시 후에는 공개 화면을 열되 로그인 뒤 화면과 AI 크롤러를 막는다 (policy/crawling).
export function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const { locales, defaultLocale } = routing;
  const body =
    prelaunchRobotsTxt(origin, locales, defaultLocale) ??
    launchRobotsTxt(origin, locales, defaultLocale);
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
