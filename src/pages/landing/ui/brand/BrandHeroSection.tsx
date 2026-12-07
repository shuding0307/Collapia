import { getTranslations } from 'next-intl/server';

import { isPrelaunchMode, PRE_REGISTER_PATHS } from '@/shared/config/prelaunch';
import { Link } from '@/shared/i18n';
import { buttonStyles, PageContainer } from '@/shared/ui';

export async function BrandHeroSection() {
  const t = await getTranslations('landing.brand.hero');

  return (
    <section aria-labelledby="brand-hero-title" className="pt-8 pb-16 break-keep md:pb-20">
      <PageContainer className="flex flex-col gap-6">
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
        {isPrelaunchMode() ? (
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
