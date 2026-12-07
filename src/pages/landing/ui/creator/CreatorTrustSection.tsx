import { BadgeCheck, FileText, Star, type LucideIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { LandingSection } from '../LandingSection';

const ITEMS: { key: 'verification' | 'agreement' | 'review'; icon: LucideIcon }[] = [
  { key: 'verification', icon: BadgeCheck },
  { key: 'agreement', icon: FileText },
  { key: 'review', icon: Star },
];

// 안전한 협업 환경: 인증 표시 · 표준 협업 계약 · 후기 (policy 문서에 있는 규칙만).
export async function CreatorTrustSection() {
  const t = await getTranslations('landing.creator.trust');

  return (
    <LandingSection id="creator-trust">
      <div className="flex flex-col gap-10">
        <h2
          id="creator-trust-title"
          className="max-w-2xl text-2xl font-semibold text-neutral-900 md:text-3xl"
        >
          {t('title')}
        </h2>
        <ul className="grid gap-x-12 gap-y-8 md:grid-cols-3">
          {ITEMS.map(({ key, icon: Icon }) => (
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
