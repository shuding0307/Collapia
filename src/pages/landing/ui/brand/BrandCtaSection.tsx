import { getTranslations } from 'next-intl/server';

import {
  isCompanySignupOpen,
  isPrelaunchMode,
  PRE_REGISTER_PATHS,
} from '@/shared/config/prelaunch';
import { Link } from '@/shared/i18n';
import { buttonStyles } from '@/shared/ui';

import { LandingSection } from '../LandingSection';
import { BrowseBrandsButton } from './BrowseBrandsButton';

interface Props {
  /** 사전 신청 모드에서는 맨 위(탭 바로 아래)로 올라가서 페이지 제목(h1)이 된다 */
  isLead?: boolean;
}

export async function BrandCtaSection({ isLead = false }: Props) {
  const Heading = isLead ? 'h1' : 'h2';
  const isPrelaunch = isPrelaunchMode() && !isCompanySignupOpen();
  const t = await getTranslations('landing.brand.cta');

  return (
    <LandingSection id="brand-cta" tone="surface" className={isLead ? 'mt-8' : undefined}>
      <div
        className={
          isPrelaunch
            ? 'flex flex-col items-center gap-8 text-center'
            : 'flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between'
        }
      >
        <div className="flex max-w-2xl flex-col gap-2">
          <Heading
            id="brand-cta-title"
            className={
              isLead
                ? 'text-3xl leading-tight font-semibold tracking-tight text-neutral-900 md:text-4xl'
                : 'text-2xl font-semibold text-neutral-900 md:text-3xl'
            }
          >
            {t('title')}
          </Heading>
          <p className="leading-relaxed text-neutral-600">
            {t(isPrelaunch ? 'prelaunchDescription' : 'description')}
          </p>
        </div>
        {isPrelaunch ? (
          <Link
            href={PRE_REGISTER_PATHS.brand}
            className={buttonStyles({ variant: 'primary', size: 'lg' })}
          >
            {t('preRegister')}
          </Link>
        ) : (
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
