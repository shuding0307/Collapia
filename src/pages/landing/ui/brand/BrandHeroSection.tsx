import { getTranslations } from 'next-intl/server';

import { isCompanySignupOpen, isPrelaunchMode } from '@/shared/config/prelaunch';
import { Link } from '@/shared/i18n';
import { RoleTabList } from '../LandingRoleTabs';
import { buttonStyles, PageContainer } from '@/shared/ui';

export async function BrandHeroSection() {
  const t = await getTranslations('landing.brand.hero');

  return (
    <section
      aria-labelledby="brand-hero-title"
      className="border-b border-neutral-200 bg-accent-subtle pt-8 pb-14 break-keep md:min-h-[620px]"
    >
      <PageContainer className="flex flex-col gap-6">
        <RoleTabList className="mb-4" />
        <h1
          id="brand-hero-title"
          className="max-w-3xl text-3xl leading-tight font-semibold tracking-tight text-neutral-900 md:text-5xl md:leading-tight"
        >
          <span className="block">{t('titleLine1')}</span>
          <span className="block">{t('titleLine2')}</span>
        </h1>
        <p className="max-w-xl text-base leading-relaxed text-neutral-600 md:text-lg">
          {t('description')}
        </p>
        {/* 사전 신청 모드에서 회사 가입이 닫혀 있는 동안은 버튼을 두지 않는다 (기업 사전 신청은 없앴다) */}
        {(!isPrelaunchMode() || isCompanySignupOpen()) && (
          <Link
            href="/signup"
            className={buttonStyles({ variant: 'primary', className: 'self-start' })}
          >
            {t('primary')}
          </Link>
        )}
      </PageContainer>
    </section>
  );
}
