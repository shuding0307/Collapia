import { CreatorConditionsSection } from './CreatorConditionsSection';
import { CreatorContentSection } from './CreatorContentSection';
import { CreatorCtaSection } from './CreatorCtaSection';
import { CreatorFlowSection } from './CreatorFlowSection';
import { CreatorHeroSection } from './CreatorHeroSection';
import { CreatorTrustSection } from './CreatorTrustSection';
import { CreatorValueSection } from './CreatorValueSection';

// 크리에이터 탭: 히어로 → 가치 → 팔로워보다 콘텐츠 → 이용 방법 → 협업 조건 → 안전장치 → CTA.
export function CreatorLanding() {
  return (
    <>
      <CreatorHeroSection />
      <CreatorValueSection />
      <CreatorContentSection />
      <CreatorFlowSection />
      <CreatorConditionsSection />
      <CreatorTrustSection />
      <CreatorCtaSection />
    </>
  );
}
