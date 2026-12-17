import { readSitemapEntries } from '@/shared/api/seo/sitemap.server';
import { routing } from '@/shared/i18n';
import { launchSitemapXml, prelaunchSitemapXml } from '@/shared/lib';

// 사전 신청 모드에서는 랜딩 · 사전 신청 폼만, 출시 후에는 공고 · 브랜드 · (검색 노출을 켠) 크리에이터 주소를 담는다 (policy/crawling).
export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const { locales, defaultLocale } = routing;
  const body =
    prelaunchSitemapXml(origin, locales, defaultLocale) ??
    launchSitemapXml(origin, locales, defaultLocale, await launchEntries());
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}

async function launchEntries() {
  const { jobs, brands, creators } = await readSitemapEntries();
  return [
    { path: '/' },
    { path: '/jobs' },
    { path: '/brands' },
    ...jobs.map((job) => ({ path: `/jobs/${job.id}`, updatedAt: job.updatedAt })),
    ...brands.map((brand) => ({ path: `/brands/${brand.slug}`, updatedAt: brand.updatedAt })),
    ...creators.map((creator) => ({
      path: `/creators/${creator.handle}`,
      updatedAt: creator.updatedAt,
    })),
  ];
}
