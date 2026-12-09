import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/shared/i18n/request.ts');

const isDev = process.env.NODE_ENV === 'development';
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseWs = supabaseUrl.replace(/^http/, 'ws');

// Google Tag Manager · GA4 (NEXT_PUBLIC_GTM_ID 가 있을 때만 허용한다, SECURITY 9장).
const hasGtm = Boolean(process.env.NEXT_PUBLIC_GTM_ID?.trim());
const gtmScript = hasGtm ? ' https://www.googletagmanager.com' : '';
const gaConnect = hasGtm
  ? ' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com'
  : '';
// Cloudflare Turnstile (봇 차단): 사이트 키가 있을 때만 허용한다.
const hasTurnstile = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim());
const turnstileOrigin = hasTurnstile ? ' https://challenges.cloudflare.com' : '';
const gaImg = hasGtm ? ' https://www.googletagmanager.com https://*.google-analytics.com' : '';

// Nonce 없는 정적 CSP: 공개 페이지 캐시(ISR)를 유지하기 위해 (ADR-0019).
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}${gtmScript}${turnstileOrigin}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' blob: data: ${supabaseUrl}${gaImg}`,
  "font-src 'self'",
  `connect-src 'self' ${supabaseUrl} ${supabaseWs}${gaConnect}${turnstileOrigin}`,
  // 포트폴리오·샘플 링크 영상 플레이어 (ADR-0011)
  `frame-src${turnstileOrigin} https://www.youtube.com https://www.youtube-nocookie.com https://www.tiktok.com https://www.instagram.com https://drive.google.com`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }];
  },
};

export default withNextIntl(nextConfig);
