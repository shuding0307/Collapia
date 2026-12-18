import { getTranslations } from 'next-intl/server';

import {
  isCompanySignupOpen,
  isPrelaunchMode,
  PRE_REGISTER_PATHS,
} from '@/shared/config/prelaunch';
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
          ? 'border-b border-neutral-200 bg-accent-subtle pt-6 pb-14 break-keep md:min-h-[620px] md:pt-8'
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
        {isPrelaunchMode() && !isCompanySignupOpen() ? (
          <div className="flex flex-col items-start gap-3">
            <Link
              href={PRE_REGISTER_PATHS.brand}
              className={buttonStyles({ variant: 'primary', size: 'lg' })}
            >
              {t('preRegister')}
            </Link>
            <p className="text-sm text-neutral-500">{t('prelaunchNote')}</p>
          </div>
        ) : (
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
