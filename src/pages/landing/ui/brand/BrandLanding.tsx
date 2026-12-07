import { BrandCtaSection } from './BrandCtaSection';
import { BrandFlowSection } from './BrandFlowSection';
import { BrandHeroSection } from './BrandHeroSection';
import { BrandRulesSection } from './BrandRulesSection';
import { BrandTrustSection } from './BrandTrustSection';
import { BrandValueSection } from './BrandValueSection';

// 브랜드 · 매니저 탭: 히어로 → 가치 → 이용 방법 → 광고 표기 · 계약 → 신뢰 장치 → CTA.
export function BrandLanding() {
  return (
    <>
      <BrandHeroSection />
      <BrandValueSection />
      <BrandFlowSection />
      <BrandRulesSection />
      <BrandTrustSection />
      <BrandCtaSection />
    </>
  );
}
