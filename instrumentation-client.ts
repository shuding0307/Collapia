import * as Sentry from '@sentry/nextjs';

import { sentryOptions } from '@/shared/config/sentry';

// 브라우저 에러 모니터링 (SECURITY 11장). DSN 이 없으면 꺼진 채로 둔다.
Sentry.init(sentryOptions);

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
