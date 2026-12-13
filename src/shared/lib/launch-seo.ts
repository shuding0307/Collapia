// 출시 후 robots.txt · sitemap.xml 본문 (policy/crawling). 사전 신청 모드의 본문은 prelaunch-seo.ts.

// 학습·답변용 AI 크롤러와 데이터 수집 봇. robots.txt 는 규칙을 지키는 봇만 따르므로 방화벽 봇 차단과 함께 쓴다.
export const BLOCKED_CRAWLERS = [
  'GPTBot',
  'ChatGPT-User',
  'OAI-SearchBot',
  'ClaudeBot',
  'Claude-Web',
  'anthropic-ai',
  'CCBot',
  'Google-Extended',
  'Applebot-Extended',
  'Bytespider',
  'PerplexityBot',
  'Perplexity-User',
  'Amazonbot',
  'cohere-ai',
  'Diffbot',
  'FacebookBot',
  'meta-externalagent',
  'ImagesiftBot',
  'Omgilibot',
] as const;

// 로그인 뒤 화면과 API. 색인할 이유가 없고, 화면마다 noindex 도 따로 걸려 있다
const PRIVATE_PATHS = [
  '/admin',
  '/studio',
  '/messages',
  '/me',
  '/notifications',
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/onboarding',
  '/managers',
] as const;

function localePrefixes(locales: readonly string[], defaultLocale: string) {
  return locales.map((locale) => (locale === defaultLocale ? '' : `/${locale}`));
}

export function launchRobotsTxt(origin: string, locales: readonly string[], defaultLocale: string) {
  const prefixes = localePrefixes(locales, defaultLocale);
  const disallows = prefixes.flatMap((prefix) =>
    PRIVATE_PATHS.map((path) => `Disallow: ${prefix}${path}`),
  );
  const blocked = BLOCKED_CRAWLERS.flatMap((agent) => [`User-agent: ${agent}`, 'Disallow: /', '']);
  return [
    ...blocked,
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    ...disallows,
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');
}

interface Entry {
  path: string;
  updatedAt?: string;
}

export function launchSitemapXml(
  origin: string,
  locales: readonly string[],
  defaultLocale: string,
  entries: Entry[],
) {
  const prefixes = localePrefixes(locales, defaultLocale);
  const urls = entries.flatMap(({ path, updatedAt }) =>
    prefixes.map((prefix) => {
      const loc = `${origin}${prefix}${path === '/' && prefix ? '' : path}`;
      const lastmod = updatedAt ? `<lastmod>${updatedAt.slice(0, 10)}</lastmod>` : '';
      return `  <url><loc>${loc}</loc>${lastmod}</url>`;
    }),
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}
