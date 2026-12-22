import { BrandClosing } from './BrandClosing';
import { BrandFlowSection } from './BrandFlowSection';
import { BrandHeroSection } from './BrandHeroSection';
import { BrandValueSection } from './BrandValueSection';

// 브랜드 · 매니저 탭: 히어로 → 기능 세 가지 → 네 단계 → 브랜드 인증 + CTA (2026-12-22 시안). 섹션 하나가 노트북 한 화면이다.
export function BrandLanding() {
  return (
    <>
      <BrandHeroSection />
      <BrandValueSection />
      <BrandFlowSection />
      <BrandClosing />
    </>
  );
}
