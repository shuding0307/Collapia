import { getTranslations } from 'next-intl/server';

import { isPrelaunchMode } from '@/shared/config/prelaunch';

import { BrandLanding } from './brand/BrandLanding';
import { CreatorLanding } from './creator/CreatorLanding';
import { LandingRoleTabs } from './LandingRoleTabs';

// 랜딩 (10단계 출시 준비에서 sitemap·SEO 를 붙인다). 크리에이터 / 브랜드 · 매니저 탭으로 나눈다 (2026-12-07 시안).
export async function LandingPage() {
  const t = await getTranslations('landing.tabs');

  return (
    <LandingRoleTabs
      tabsInHero={!isPrelaunchMode()}
      label={t('label')}
      labels={{ creator: t('creator'), brand: t('brand') }}
      creator={<CreatorLanding />}
      brand={<BrandLanding />}
    />
  );
}
