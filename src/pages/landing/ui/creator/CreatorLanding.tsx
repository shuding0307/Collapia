import { isPrelaunchMode } from '@/shared/config/prelaunch';

import { CreatorCheckSection } from './CreatorCheckSection';
import { CreatorClosing } from './CreatorClosing';
import { CreatorFlowSection } from './CreatorFlowSection';
import { CreatorHeroSection } from './CreatorHeroSection';
import { CreatorPrelaunchLead } from './CreatorPrelaunchLead';

// 크리에이터 탭: 히어로 → 네 단계 → 지원 전 확인 → 안전 안내 + CTA (2026-12-18 시안). 섹션 하나가 노트북 한 화면이다.
export function CreatorLanding() {
  // 사전 신청 모드에서는 CTA 를 맨 위로, 히어로를 맨 아래로 바꿔 둔다 (수현 2026-12-08)
  const isPrelaunch = isPrelaunchMode();
  return (
    <>
      {isPrelaunch ? <CreatorPrelaunchLead /> : <CreatorHeroSection />}
      <CreatorFlowSection />
      <CreatorCheckSection />
      <CreatorClosing />
      {isPrelaunch && <CreatorHeroSection isLead={false} />}
    </>
  );
}
