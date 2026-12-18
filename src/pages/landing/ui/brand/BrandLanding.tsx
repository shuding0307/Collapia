import { BrandCtaSection } from './BrandCtaSection';
import { BrandFlowSection } from './BrandFlowSection';
import { BrandHeroSection } from './BrandHeroSection';
import { BrandRulesSection } from './BrandRulesSection';
import { BrandTrustSection } from './BrandTrustSection';
import { BrandValueSection } from './BrandValueSection';

// 브랜드 · 매니저 탭: 히어로 → 가치 → 이용 방법 → 광고 표기 · 계약 → 신뢰 장치 → CTA.
// 사전 신청 모드도 같은 구성이고, 회사 가입이 닫혀 있는 동안은 버튼만 없다 (2026-12-19, 수현).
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
