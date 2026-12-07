import { getTranslations } from 'next-intl/server';

import { LandingSection } from '../LandingSection';

// 팔로워가 적거나 막 시작하는 크리에이터의 진입장벽을 낮추는 문장. 이용 방법 바로 앞에 둔다.
export async function CreatorContentSection() {
  const t = await getTranslations('landing.creator.content');

  return (
    <LandingSection id="creator-content" tone="accent">
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
        <h2
          id="creator-content-title"
          className="text-2xl font-semibold text-neutral-900 md:text-3xl"
        >
          {t('title')}
        </h2>
        <p className="leading-relaxed text-neutral-600 md:text-lg">{t('description')}</p>
      </div>
    </LandingSection>
  );
}
