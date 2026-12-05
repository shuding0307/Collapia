import { BoardSection } from './BoardSection';
import { ConditionsSection } from './ConditionsSection';
import { CtaSection } from './CtaSection';
import { FlowSection } from './FlowSection';
import { HeroSection } from './HeroSection';
import { TrustSection } from './TrustSection';

// 랜딩 (10단계 출시 준비에서 sitemap·SEO 를 붙인다). 섹션 순서와 내용은 와이어프레임이 없어 스토리보드와 정책 문서를 따른다.
export function LandingPage() {
  return (
    <>
      <HeroSection />
      <FlowSection />
      <ConditionsSection />
      <BoardSection />
      <TrustSection />
      <CtaSection />
    </>
  );
}
