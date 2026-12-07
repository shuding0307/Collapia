import { getTranslations } from 'next-intl/server';

import { LandingSection } from '../LandingSection';

const ITEMS = ['consent', 'identity', 'agreement'] as const;

// 광고 표기 · 표준 협업 계약 필수 안내와 중개자 고지 (policy/ad-disclosure, collaboration-agreement, 약관 제14조).
export async function BrandRulesSection() {
  const t = await getTranslations('landing.brand.rules');

  return (
    <LandingSection id="brand-rules" tone="surface">
      <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-14">
        <div className="flex flex-col gap-4">
          <h2
            id="brand-rules-title"
            className="text-2xl font-semibold text-neutral-900 md:text-3xl"
          >
            <span className="block">{t('titleLine1')}</span>
            <span className="block">{t('titleLine2')}</span>
          </h2>
          <p className="leading-relaxed text-neutral-600">{t('description')}</p>
          <p className="text-sm leading-relaxed text-neutral-500">{t('intermediary')}</p>
        </div>
        <ul className="divide-y divide-neutral-200 rounded-card border border-neutral-200">
          {ITEMS.map((key) => (
            <li key={key} className="flex flex-col gap-1 px-6 py-5">
              <h3 className="text-[15px] font-semibold text-neutral-900">{t(`${key}.title`)}</h3>
              <p className="text-sm leading-relaxed text-neutral-600">{t(`${key}.description`)}</p>
            </li>
          ))}
        </ul>
      </div>
    </LandingSection>
  );
}
