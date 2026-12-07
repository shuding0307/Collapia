import { prelaunchRobotsTxt } from '@/shared/lib';
import { routing } from '@/shared/i18n';

// 사전 신청 모드에서만 랜딩 · 사전 신청 폼을 허용하는 robots.txt 를 내놓는다. 모드가 꺼져 있으면 지금처럼 404.
export function GET(request: Request) {
  const body = prelaunchRobotsTxt(
    new URL(request.url).origin,
    routing.locales,
    routing.defaultLocale,
  );
  if (!body) return new Response('Not found', { status: 404 });
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
