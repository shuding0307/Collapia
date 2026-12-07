import { getTranslations } from 'next-intl/server';

import { isPrelaunchMode, PRE_REGISTER_PATHS } from '@/shared/config/prelaunch';
import { Link } from '@/shared/i18n';
import { buttonStyles, PageContainer } from '@/shared/ui';

export async function CreatorHeroSection() {
  const t = await getTranslations('landing.creator.hero');

  return (
    <section aria-labelledby="creator-hero-title" className="pt-8 pb-16 break-keep md:pb-20">
      <PageContainer className="flex flex-col gap-6">
        <h1
          id="creator-hero-title"
          className="max-w-3xl text-3xl leading-tight font-semibold tracking-tight text-neutral-900 md:text-5xl md:leading-tight"
        >
          {t('title')}
        </h1>
        <p className="max-w-xl text-base leading-relaxed text-neutral-600 md:text-lg">
          {t('description')}
        </p>
        {isPrelaunchMode() ? (
          <div className="flex flex-col items-start gap-3">
            <Link
              href={PRE_REGISTER_PATHS.creator}
              className={buttonStyles({ variant: 'primary', size: 'lg' })}
            >
              {t('preRegister')}
            </Link>
            <p className="text-sm text-neutral-500">{t('prelaunchNote')}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link href="/jobs" className={buttonStyles({ variant: 'primary' })}>
              {t('primary')}
            </Link>
            <Link href="/signup" className={buttonStyles()}>
              {t('secondary')}
            </Link>
          </div>
        )}
      </PageContainer>
    </section>
  );
}
