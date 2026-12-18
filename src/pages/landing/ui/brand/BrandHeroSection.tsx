import { getTranslations } from 'next-intl/server';

import { isCompanySignupOpen, isPrelaunchMode } from '@/shared/config/prelaunch';
import { Link } from '@/shared/i18n';
import { RoleTabList } from '../LandingRoleTabs';
import { buttonStyles, PageContainer } from '@/shared/ui';

interface Props {
  /** 사전 신청 모드에서는 맨 아래로 내려가서 h2 로 그린다 */
  isLead?: boolean;
}

export async function BrandHeroSection({ isLead = true }: Props) {
  const Heading = isLead ? 'h1' : 'h2';
  const t = await getTranslations('landing.brand.hero');

  return (
    <section
      aria-labelledby="brand-hero-title"
      className={
        isLead
          ? 'mt-6 border-b border-neutral-200 bg-accent-subtle py-14 break-keep md:min-h-[620px]'
          : 'py-16 break-keep md:py-24'
      }
    >
      <PageContainer className="flex flex-col gap-6">
        {isLead && !isPrelaunchMode() && <RoleTabList className="mb-4" />}
        <Heading
          id="brand-hero-title"
          className="max-w-3xl text-3xl leading-tight font-semibold tracking-tight text-neutral-900 md:text-5xl md:leading-tight"
        >
          <span className="block">{t('titleLine1')}</span>
          <span className="block">{t('titleLine2')}</span>
        </Heading>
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
