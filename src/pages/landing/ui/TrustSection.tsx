import { BadgeCheck, Flag, Lock, Star, type LucideIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { LandingSection } from './LandingSection';

const ITEMS: { key: 'badge' | 'unverified' | 'sample' | 'review'; icon: LucideIcon }[] = [
  { key: 'badge', icon: BadgeCheck },
  { key: 'unverified', icon: Flag },
  { key: 'sample', icon: Lock },
  { key: 'review', icon: Star },
];

// 인증 배지 · 미인증 안전장치 · 샘플 보호 · 후기: policy 문서에 있는 규칙만 적는다.
export async function TrustSection() {
  const t = await getTranslations('landing.trust');

  return (
    <LandingSection id="trust">
      <div className="flex flex-col gap-10">
        <h2
          id="trust-title"
          className="max-w-2xl text-2xl font-semibold text-neutral-900 md:text-3xl"
        >
          {t('title')}
        </h2>
        <ul className="grid gap-x-12 gap-y-8 md:grid-cols-2">
          {ITEMS.map(({ key, icon: Icon }) => (
            <li key={key} className="flex gap-4">
              <Icon
                aria-hidden
                size={20}
                strokeWidth={1.5}
                className="mt-0.5 shrink-0 text-neutral-500"
              />
              <div className="flex flex-col gap-1.5">
                <h3 className="font-medium text-neutral-900">{t(`${key}.title`)}</h3>
                <p className="text-sm leading-relaxed text-neutral-600">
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
