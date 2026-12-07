import { getTranslations } from 'next-intl/server';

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
        <Link
          href="/signup"
          className={buttonStyles({ variant: 'primary', className: 'self-start' })}
        >
          {t('primary')}
        </Link>
      </PageContainer>
    </section>
  );
}
