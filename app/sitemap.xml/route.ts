import { routing } from '@/shared/i18n';
import { launchSitemapXml } from '@/shared/lib';

// 로그인 없이 볼 수 있는 랜딩 · 공고 목록만 담는다 (policy/crawling).
export function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const { locales, defaultLocale } = routing;
  const body = launchSitemapXml(origin, locales, defaultLocale, [{ path: '/' }, { path: '/jobs' }]);
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
