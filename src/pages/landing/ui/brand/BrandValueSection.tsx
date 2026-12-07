import { Columns3, Search, Users, type LucideIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { LandingSection } from '../LandingSection';

const ITEMS: { key: 'board' | 'offer' | 'manager'; icon: LucideIcon }[] = [
  { key: 'board', icon: Columns3 },
  { key: 'offer', icon: Search },
  { key: 'manager', icon: Users },
];

// 모집부터 선정까지 브랜드가 얻는 것 세 가지.
export async function BrandValueSection() {
  const t = await getTranslations('landing.brand.value');

  return (
    <LandingSection id="brand-value" tone="surface">
      <div className="flex flex-col gap-10">
        <h2
          id="brand-value-title"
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
