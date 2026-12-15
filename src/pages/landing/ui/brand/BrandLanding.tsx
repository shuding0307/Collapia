import { isCompanySignupOpen, isPrelaunchMode } from '@/shared/config/prelaunch';

import { BrandCtaSection } from './BrandCtaSection';
import { BrandFlowSection } from './BrandFlowSection';
import { BrandHeroSection } from './BrandHeroSection';
import { BrandRulesSection } from './BrandRulesSection';
import { BrandTrustSection } from './BrandTrustSection';
import { BrandValueSection } from './BrandValueSection';

// 브랜드 · 매니저 탭: 히어로 → 가치 → 이용 방법 → 광고 표기 · 계약 → 신뢰 장치 → CTA.
export function BrandLanding() {
  // 사전 신청 모드에서는 맨 아래 CTA 상자를 맨 위로, 히어로를 맨 아래로 바꿔 둔다 (수현 2026-12-08)
  const isPrelaunch = isPrelaunchMode() && !isCompanySignupOpen();
  return (
    <>
      {isPrelaunch ? <BrandCtaSection isLead /> : <BrandHeroSection />}
      <BrandValueSection />
      <BrandFlowSection />
      <BrandRulesSection />
      <BrandTrustSection />
      {isPrelaunch ? <BrandHeroSection isLead={false} /> : <BrandCtaSection />}
    </>
  );
}
