import { BadgeCheck, Star, type LucideIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { REVIEWS_ENABLED } from '@/shared/config/features';

import { LandingSection } from '../LandingSection';

const ITEMS: { key: 'badge' | 'review'; icon: LucideIcon }[] = [
  { key: 'badge', icon: BadgeCheck },
  { key: 'review', icon: Star },
];

// 인증 배지와 후기 (policy 문서에 있는 규칙만). 후기는 REVIEWS_ENABLED 가 켜질 때까지 숨긴다.
export async function BrandTrustSection() {
  const t = await getTranslations('landing.brand.trust');
  const items = ITEMS.filter(({ key }) => key !== 'review' || REVIEWS_ENABLED);

  return (
    <LandingSection id="brand-trust">
      <div className="flex flex-col gap-10">
        <h2
          id="brand-trust-title"
          className="max-w-2xl text-2xl font-semibold text-neutral-900 md:text-3xl"
        >
          {t('title')}
        </h2>
        <ul className="grid gap-x-12 gap-y-8 md:grid-cols-2">
          {items.map(({ key, icon: Icon }) => (
            <li key={key} className="flex gap-4">
              <Icon
                aria-hidden
                size={20}
                strokeWidth={1.5}
                className="mt-0.5 shrink-0 text-neutral-500"
              />
              <div className="flex flex-col gap-1.5">
                <h3 className="font-semibold text-neutral-900">{t(`${key}.title`)}</h3>
                <p className="text-[15px] leading-relaxed text-neutral-600">
                  {t(`${key}.description`)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </LandingSection>
  );
}
