import { ArrowUpRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { COACHING_SURVEY_URL } from '@/shared/config/survey';
import { buttonStyles, PageContainer } from '@/shared/ui';

// 히어로 바로 아래 한 줄: 1:1 밀착 코칭 사전 수요조사 안내. 버튼은 구글 폼을 새 탭으로 연다.
export async function CreatorCoachingBand() {
  const t = await getTranslations('landing.creator.coaching');

  return (
    <section
      aria-labelledby="creator-coaching-title"
      className="border-b border-neutral-200 bg-neutral-0 py-8 break-keep"
    >
      <PageContainer className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between md:gap-8">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h2
            id="creator-coaching-title"
            className="text-xl font-semibold text-neutral-900 md:text-2xl"
          >
            {t('title')}
          </h2>
          <p className="text-base leading-relaxed text-neutral-600">{t('description')}</p>
        </div>
        <a
          href={COACHING_SURVEY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonStyles({
            className:
              'h-12 shrink-0 border-brand-light px-5 text-base text-brand-deep hover:border-accent',
          })}
        >
          {t('cta')}
          <ArrowUpRight aria-hidden size={16} strokeWidth={1.5} />
        </a>
      </PageContainer>
    </section>
  );
}
