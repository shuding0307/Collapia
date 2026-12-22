import { CreatorCheckSection } from './CreatorCheckSection';
import { CreatorClosing } from './CreatorClosing';
import { CreatorCoachingBand } from './CreatorCoachingBand';
import { CreatorFlowSection } from './CreatorFlowSection';
import { CreatorHeroSection } from './CreatorHeroSection';

// 크리에이터 탭: 히어로 → 코칭 수요조사 띠(2026-12-22) → 네 단계 → 지원 전 확인 → 안전 안내 + CTA (2026-12-18 시안). 섹션 하나가 노트북 한 화면이다.
// 사전 신청 모드도 같은 구성이고 버튼만 "사전 신청하기"로 바뀐다 (2026-12-19, 수현).
export function CreatorLanding() {
  return (
    <>
      <CreatorHeroSection />
      <CreatorCoachingBand />
      <CreatorFlowSection />
      <CreatorCheckSection />
      <CreatorClosing />
    </>
  );
}
