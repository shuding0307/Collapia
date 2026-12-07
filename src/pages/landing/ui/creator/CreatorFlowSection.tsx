import { getTranslations } from 'next-intl/server';

import { Card } from '@/shared/ui';

import { LandingSection } from '../LandingSection';

const STEPS = ['step1', 'step2', 'step3', 'step4'] as const;

// 이용 방법 네 단계.
export async function CreatorFlowSection() {
  const t = await getTranslations('landing.creator.flow');

  return (
    <LandingSection id="creator-flow">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-14">
        <div className="flex flex-col gap-4">
          <h2
            id="creator-flow-title"
            className="text-2xl font-semibold text-neutral-900 md:text-3xl"
          >
            {t('title')}
          </h2>
          <p className="leading-relaxed text-neutral-600">{t('description')}</p>
        </div>
        <ol className="grid gap-4 sm:grid-cols-2">
          {STEPS.map((step, index) => (
            <li key={step}>
              <Card className="flex h-full flex-col gap-2">
                <span
                  aria-hidden
                  className="flex size-7 items-center justify-center rounded-full border border-neutral-200 text-sm text-neutral-600 tabular-nums"
                >
                  {index + 1}
                </span>
                <h3 className="mt-1 font-semibold text-neutral-900">{t(`${step}.title`)}</h3>
                <p className="text-sm leading-relaxed text-neutral-600">
                  {t(`${step}.description`)}
                </p>
              </Card>
            </li>
          ))}
        </ol>
      </div>
    </LandingSection>
  );
}
