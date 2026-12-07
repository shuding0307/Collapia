import { isPrelaunchMode } from '@/shared/config/prelaunch';

import { CreatorConditionsSection } from './CreatorConditionsSection';
import { CreatorContentSection } from './CreatorContentSection';
import { CreatorCtaSection } from './CreatorCtaSection';
import { CreatorFlowSection } from './CreatorFlowSection';
import { CreatorHeroSection } from './CreatorHeroSection';
import { CreatorTrustSection } from './CreatorTrustSection';
import { CreatorValueSection } from './CreatorValueSection';

// 크리에이터 탭: 히어로 → 가치 → 팔로워보다 콘텐츠 → 이용 방법 → 협업 조건 → 안전장치 → CTA.
export function CreatorLanding() {
  // 사전 신청 모드에서는 맨 아래 CTA 상자를 맨 위로, 히어로를 맨 아래로 바꿔 둔다 (수현 2026-12-08)
  const isPrelaunch = isPrelaunchMode();
  return (
    <>
      {isPrelaunch ? <CreatorCtaSection isLead /> : <CreatorHeroSection />}
      <CreatorValueSection />
      <CreatorContentSection />
      <CreatorFlowSection />
      <CreatorConditionsSection />
      <CreatorTrustSection />
      {isPrelaunch ? <CreatorHeroSection isLead={false} /> : <CreatorCtaSection />}
    </>
  );
}
