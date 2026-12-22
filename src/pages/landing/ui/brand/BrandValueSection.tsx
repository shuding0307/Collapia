import { Play, User } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { Card, Reveal } from '@/shared/ui';

import { LandingSection } from '../LandingSection';

const ITEMS = ['review', 'offer', 'team'] as const;

// 모집부터 선정까지 브랜드가 쓰는 기능 세 가지. 카드 위 그림은 장식이다.
export async function BrandValueSection() {
  const t = await getTranslations('landing.brand.value');

  return (
    <LandingSection id="brand-value" isFullScreen>
      <div className="flex flex-col gap-8">
        <Reveal>
          <h2
            id="brand-value-title"
            className="text-2xl leading-snug font-semibold text-neutral-900 md:text-3xl md:leading-snug"
          >
            {t('title')}
          </h2>
        </Reveal>
        <ul className="grid gap-4 md:grid-cols-3">
          {ITEMS.map((key, index) => (
            <Reveal as="li" key={key} index={index}>
              <Card className="flex h-full flex-col gap-4 p-6">
                <div
                  aria-hidden
                  className="flex h-30 items-center justify-center gap-2.5 rounded-card bg-accent-subtle"
                >
                  <ValueArt kind={key} chip={t('offer.chip')} />
                </div>
                <h3 className="text-lg leading-snug font-semibold text-neutral-900 md:whitespace-pre-line">
                  {t(`${key}.title`)}
                </h3>
                <p className="text-sm leading-relaxed text-neutral-600">
                  {t(`${key}.description`)}
                </p>
              </Card>
            </Reveal>
          ))}
        </ul>
      </div>
    </LandingSection>
  );
}

const TILE = 'flex items-center justify-center rounded-card border border-neutral-200 bg-neutral-0';

function ValueArt({ kind, chip }: { kind: (typeof ITEMS)[number]; chip: string }) {
  if (kind === 'review') {
    return (
      <>
        <span className={`h-22 w-[70px] text-brand-light ${TILE}`}>
          <User size={28} strokeWidth={1.5} />
        </span>
        <span className={`h-22 w-[70px] text-accent ${TILE}`}>
          <Play size={26} strokeWidth={1.5} fill="currentColor" />
        </span>
      </>
    );
  }
  if (kind === 'offer') {
    return (
      <span className={`h-23 w-30 flex-col gap-2 text-brand-light ${TILE}`}>
        <User size={30} strokeWidth={1.5} />
        <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs text-neutral-0">{chip}</span>
      </span>
    );
  }
  return (
    <>
      <User size={40} strokeWidth={1.5} className="text-brand-light" />
      <User size={52} strokeWidth={1.5} className="text-accent" />
      <User size={40} strokeWidth={1.5} className="text-brand-light" />
    </>
  );
}
