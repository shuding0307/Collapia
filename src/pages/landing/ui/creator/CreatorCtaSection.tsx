import { getTranslations } from 'next-intl/server';

import { isPrelaunchMode, PRE_REGISTER_PATHS } from '@/shared/config/prelaunch';
import { Link } from '@/shared/i18n';
import { buttonStyles } from '@/shared/ui';

import { LandingSection } from '../LandingSection';

export async function CreatorCtaSection() {
  const isPrelaunch = isPrelaunchMode();
  const t = await getTranslations('landing.creator.cta');

  return (
    <LandingSection id="creator-cta" tone="surface">
      <div
        className={
          isPrelaunch
            ? 'flex flex-col items-center gap-8 text-center'
            : 'flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between'
        }
      >
        <div className="flex max-w-2xl flex-col gap-2">
          <h2
            id="creator-cta-title"
            className="text-2xl font-semibold text-neutral-900 md:text-3xl"
          >
            {t('title')}
          </h2>
          <p className="leading-relaxed text-neutral-600">
            {t(isPrelaunch ? 'prelaunchDescription' : 'description')}
          </p>
        </div>
        {isPrelaunch ? (
          <Link
            href={PRE_REGISTER_PATHS.creator}
            className={buttonStyles({ variant: 'primary', size: 'lg' })}
          >
            {t('preRegister')}
          </Link>
        ) : (
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <Link href="/signup" className={buttonStyles({ variant: 'primary' })}>
              {t('primary')}
            </Link>
            <Link href="/jobs" className={buttonStyles()}>
              {t('secondary')}
            </Link>
          </div>
        )}
      </div>
    </LandingSection>
  );
}
