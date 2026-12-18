import { CircleCheck, Search, Send, User, type LucideIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { Card, Reveal } from '@/shared/ui';

import { LandingSection } from '../LandingSection';

const STEPS: { key: 'step1' | 'step2' | 'step3' | 'step4'; icon: LucideIcon }[] = [
  { key: 'step1', icon: User },
  { key: 'step2', icon: Search },
  { key: 'step3', icon: Send },
  { key: 'step4', icon: CircleCheck },
];

// 이용 방법 네 단계.
export async function CreatorFlowSection() {
  const t = await getTranslations('landing.creator.flow');

  return (
    <LandingSection id="creator-flow" isFullScreen>
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] xl:grid-cols-[auto_minmax(0,1fr)]">
        <Reveal className="flex flex-col gap-3.5">
          <h2
            id="creator-flow-title"
            className="text-2xl leading-snug font-semibold text-neutral-900 md:text-3xl md:leading-snug md:whitespace-pre-line"
          >
            {t('title')}
          </h2>
          <p className="leading-relaxed text-neutral-600 md:whitespace-pre-line">
            {t('description')}
          </p>
        </Reveal>
        <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {STEPS.map(({ key, icon: Icon }, index) => (
            <Reveal as="li" key={key} index={index}>
              <Card className="flex h-full flex-col gap-2.5 p-5">
                <div aria-hidden className="flex items-center justify-between gap-3.5">
                  <span className="rounded-full bg-accent-subtle px-2.5 py-0.5 text-xs font-semibold text-brand-deep tabular-nums">
                    {`0${index + 1}`}
                  </span>
                  <Icon size={26} strokeWidth={1.5} className="text-accent" />
                </div>
                <h3 className="mt-1.5 text-[17px] font-semibold text-neutral-900">
                  {t(`${key}.title`)}
                </h3>
                <p className="text-sm leading-relaxed text-neutral-600">
                  {t(`${key}.description`)}
                </p>
              </Card>
            </Reveal>
          ))}
        </ol>
      </div>
    </LandingSection>
  );
}
