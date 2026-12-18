import { getTranslations } from 'next-intl/server';

import { isCompanySignupOpen, isPrelaunchMode } from '@/shared/config/prelaunch';
import { Link } from '@/shared/i18n';
import { buttonStyles } from '@/shared/ui';

import { LandingSection } from '../LandingSection';
import { BrowseBrandsButton } from './BrowseBrandsButton';

// 사전 신청 모드에서 회사 가입이 닫혀 있는 동안은 버튼을 두지 않는다 (기업 사전 신청은 없앴다)
export async function BrandCtaSection() {
  const isPrelaunch = isPrelaunchMode() && !isCompanySignupOpen();
  const t = await getTranslations('landing.brand.cta');

  return (
    <LandingSection id="brand-cta" tone="surface">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex max-w-2xl flex-col gap-2">
          <h2 id="brand-cta-title" className="text-2xl font-semibold text-neutral-900 md:text-3xl">
            {t('title')}
          </h2>
          <p className="leading-relaxed text-neutral-600">{t('description')}</p>
        </div>
        {!isPrelaunch && (
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <Link href="/signup" className={buttonStyles({ variant: 'primary' })}>
              {t('primary')}
            </Link>
            <BrowseBrandsButton label={t('secondary')} comingSoon={t('comingSoon')} />
          </div>
        )}
      </div>
    </LandingSection>
  );
}
