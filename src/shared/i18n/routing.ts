import { defineRouting } from 'next-intl/routing';

// 한국어는 접두사 없이(/jobs), 영어는 /en/jobs (ADR-0016).
export const routing = defineRouting({
  locales: ['ko', 'en'],
  defaultLocale: 'ko',
  localePrefix: 'as-needed',
});

export type Locale = (typeof routing.locales)[number];
