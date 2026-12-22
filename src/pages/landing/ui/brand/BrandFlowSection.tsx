import { Megaphone, SquarePen, UserCheck, Users, type LucideIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { Card, Reveal } from '@/shared/ui';

import { LandingSection } from '../LandingSection';

const STEPS: { key: 'step1' | 'step2' | 'step3' | 'step4'; icon: LucideIcon }[] = [
  { key: 'step1', icon: SquarePen },
  { key: 'step2', icon: Megaphone },
  { key: 'step3', icon: UserCheck },
  { key: 'step4', icon: Users },
];

// 공고 등록부터 활동 시작까지 네 단계.
export async function BrandFlowSection() {
  const t = await getTranslations('landing.brand.flow');

  return (
    <LandingSection id="brand-flow" isFullScreen>
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Reveal className="flex flex-col gap-4">
          <h2
            id="brand-flow-title"
            className="text-2xl leading-snug font-semibold text-neutral-900 md:text-3xl md:leading-snug md:whitespace-pre-line"
          >
            {t('title')}
          </h2>
          <p className="leading-relaxed text-neutral-600 md:whitespace-pre-line">
            {t('description')}
          </p>
        </Reveal>
        <ol className="grid gap-3 sm:grid-cols-2">
          {STEPS.map(({ key, icon: Icon }, index) => (
            <Reveal as="li" key={key} index={index}>
              <Card className="flex h-full flex-col gap-3 p-5">
                <div aria-hidden className="flex items-center justify-between gap-4">
                  <span className="rounded-full bg-accent-subtle px-3 py-0.5 text-xs font-semibold text-brand-deep tabular-nums">
                    {`0${index + 1}`}
                  </span>
                  <Icon size={26} strokeWidth={1.5} className="text-accent" />
                </div>
                <h3 className="mt-2 text-lg font-semibold text-neutral-900">{t(`${key}.title`)}</h3>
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
