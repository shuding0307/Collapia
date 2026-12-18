import { PageContainer, Reveal } from '@/shared/ui';

import { CreatorCtaBox } from './CreatorCtaBox';
import { CreatorTrust } from './CreatorTrust';

// 안전 안내와 마지막 CTA 를 노트북 한 화면에 함께 보여준다.
export function CreatorClosing() {
  return (
    <div className="py-16 break-keep md:flex md:min-h-[720px] md:items-center md:py-10">
      <PageContainer className="flex flex-col gap-12">
        <CreatorTrust />
        <Reveal>
          <CreatorCtaBox />
        </Reveal>
      </PageContainer>
    </div>
  );
}
