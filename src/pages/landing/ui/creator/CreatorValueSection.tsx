import { Clock, Lock, SlidersHorizontal, type LucideIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { LandingSection } from '../LandingSection';

const ITEMS: { key: 'filter' | 'sample' | 'status'; icon: LucideIcon }[] = [
  { key: 'filter', icon: SlidersHorizontal },
  { key: 'sample', icon: Lock },
  { key: 'status', icon: Clock },
];

// 지원 전에 확인할 수 있는 것 세 가지.
export async function CreatorValueSection() {
  const t = await getTranslations('landing.creator.value');

  return (
    <LandingSection id="creator-value" tone="surface">
      <div className="flex flex-col gap-10">
        <h2
          id="creator-value-title"
          className="max-w-2xl text-2xl font-semibold text-neutral-900 md:text-3xl"
        >
          {t('title')}
        </h2>
        <ul className="grid gap-10 md:grid-cols-3">
          {ITEMS.map(({ key, icon: Icon }) => (
            <li key={key} className="flex flex-col gap-2.5">
              <Icon aria-hidden size={20} strokeWidth={1.5} className="text-neutral-500" />
              <h3 className="font-semibold text-neutral-900">{t(`${key}.title`)}</h3>
              <p className="text-[15px] leading-relaxed text-neutral-600">
                {t(`${key}.description`)}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </LandingSection>
  );
}
