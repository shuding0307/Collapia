import { getTranslations } from 'next-intl/server';

import { BoardSection } from './BoardSection';
import { ConditionsSection } from './ConditionsSection';
import { CreatorLanding } from './creator/CreatorLanding';
import { CtaSection } from './CtaSection';
import { FlowSection } from './FlowSection';
import { HeroSection } from './HeroSection';
import { LandingRoleTabs } from './LandingRoleTabs';
import { TrustSection } from './TrustSection';

// 랜딩 (10단계 출시 준비에서 sitemap·SEO 를 붙인다). 크리에이터 / 브랜드 탭으로 나눈다.
// 크리에이터 쪽은 2026-12-07 확정 시안, 브랜드 쪽은 시안 확정 전이라 기존 섹션을 그대로 둔다.
export async function LandingPage() {
  const t = await getTranslations('landing.tabs');

  return (
    <LandingRoleTabs
      label={t('label')}
      labels={{ creator: t('creator'), brand: t('brand') }}
      creator={<CreatorLanding />}
      brand={
        <>
          <HeroSection />
          <FlowSection />
          <ConditionsSection />
          <BoardSection />
          <TrustSection />
          <CtaSection />
        </>
      }
    />
  );
}
