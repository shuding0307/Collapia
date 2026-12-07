import { isPrelaunchMode, PRELAUNCH_ALLOWED_PATHS } from '../config/prelaunch';

// 사전 신청 모드의 robots.txt · sitemap.xml 본문. 모드가 꺼져 있으면 null (아직 두 파일을 내놓지 않는다,
// 출시 준비 단계에서 정식 robots · sitemap 을 만든다, policy/crawling).

/** 열어 둔 화면의 모든 언어 주소 (한국어는 접두사 없음) */
function allowedUrls(origin: string, locales: readonly string[], defaultLocale: string) {
  return locales.flatMap((locale) =>
    PRELAUNCH_ALLOWED_PATHS.map((path) => {
      const prefix = locale === defaultLocale ? '' : `/${locale}`;
      return `${origin}${prefix}${path === '/' && prefix ? '' : path}`;
    }),
  );
}

export function prelaunchRobotsTxt(
  origin: string,
  locales: readonly string[],
  defaultLocale: string,
) {
  if (!isPrelaunchMode()) return null;
  const allows = locales.flatMap((locale) => {
    const prefix = locale === defaultLocale ? '' : `/${locale}`;
    return PRELAUNCH_ALLOWED_PATHS.map((path) =>
      path === '/' ? `Allow: ${prefix || '/'}$` : `Allow: ${prefix}${path}$`,
    );
  });
  return ['User-agent: *', ...allows, 'Disallow: /', '', `Sitemap: ${origin}/sitemap.xml`, ''].join(
    '\n',
  );
}

export function prelaunchSitemapXml(
  origin: string,
  locales: readonly string[],
  defaultLocale: string,
) {
  if (!isPrelaunchMode()) return null;
  const urls = allowedUrls(origin, locales, defaultLocale)
    .map((url) => `  <url><loc>${url}</loc></url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
