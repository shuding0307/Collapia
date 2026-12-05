import { getTranslations } from 'next-intl/server';

import { Link } from '@/shared/i18n';
import { buttonStyles } from '@/shared/ui';

import { LandingSection } from './LandingSection';

export async function CtaSection() {
  const t = await getTranslations('landing.cta');

  return (
    <LandingSection id="cta" tone="surface">
      <div className="flex flex-col items-start gap-6">
        <h2
          id="cta-title"
          className="max-w-2xl text-2xl font-semibold text-neutral-900 md:text-3xl"
        >
          {t('title')}
        </h2>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link href="/signup" className={buttonStyles({ variant: 'primary' })}>
            {t('primary')}
          </Link>
          <Link href="/jobs" className={buttonStyles()}>
            {t('secondary')}
          </Link>
        </div>
      </div>
    </LandingSection>
  );
}
