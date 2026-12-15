import type { ErrorEvent } from '@sentry/nextjs';

// Sentry (에러 모니터링). DSN 이 있을 때만 켠다. 비워 두면 아무것도 보내지 않는다. 바꾸면 다시 배포해야 한다.
export const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim() ?? '';

// 에러만 모은다. 성능 추적 · 세션 리플레이는 쓰지 않는다 (개인정보를 덜 보내고, 무료 한도를 아끼려고).
export const sentryOptions = {
  dsn: SENTRY_DSN || undefined,
  enabled: SENTRY_DSN !== '',
  environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
  sendDefaultPii: false,
  tracesSampleRate: 0,
  beforeSend: scrubEvent,
};

// 보내기 전에 개인정보를 지운다 (SECURITY 11장): 쿠키 · 헤더 · 요청 본문 · 사용자 이메일/IP · 주소의 쿼리 문자열.
// 화면 주소에 토큰(인증 코드)이 실리는 경우가 있어 쿼리는 통째로 뺀다.
function scrubEvent(event: ErrorEvent): ErrorEvent {
  if (event.request) {
    delete event.request.cookies;
    delete event.request.headers;
    delete event.request.data;
    delete event.request.query_string;
    if (event.request.url) event.request.url = event.request.url.split(/[?#]/)[0];
  }
  if (event.user) event.user = event.user.id ? { id: event.user.id } : undefined;
  return event;
}
