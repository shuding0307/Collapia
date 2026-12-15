import * as Sentry from '@sentry/nextjs';

import { sentryOptions } from '@/shared/config/sentry';

// 서버(Node)와 프록시(Edge) 에러 모니터링. DSN 이 없으면 꺼진 채로 둔다.
export function register() {
  Sentry.init(sentryOptions);
}

// 서버 컴포넌트 · 서버 액션 · 라우트 핸들러에서 난 에러를 받는다
export const onRequestError = Sentry.captureRequestError;
