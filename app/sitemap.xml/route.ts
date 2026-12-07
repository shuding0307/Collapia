import { prelaunchSitemapXml } from '@/shared/lib';
import { routing } from '@/shared/i18n';

// 사전 신청 모드에서만 랜딩 · 사전 신청 폼 주소를 담은 sitemap 을 내놓는다. 모드가 꺼져 있으면 지금처럼 404.
export function GET(request: Request) {
  const body = prelaunchSitemapXml(
    new URL(request.url).origin,
    routing.locales,
    routing.defaultLocale,
  );
  if (!body) return new Response('Not found', { status: 404 });
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
