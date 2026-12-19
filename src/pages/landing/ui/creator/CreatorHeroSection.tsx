import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { isPrelaunchMode, PRE_REGISTER_PATHS } from '@/shared/config/prelaunch';
import { Link } from '@/shared/i18n';
import { buttonStyles, PageContainer } from '@/shared/ui';

import { RoleTabList } from '../LandingRoleTabs';
import { HeroIllustration } from './HeroIllustration';

export async function CreatorHeroSection() {
  const t = await getTranslations('landing.creator.hero');

  return (
    <section
      aria-labelledby="creator-hero-title"
      className="border-b border-neutral-200 bg-accent-subtle pt-8 pb-14 break-keep md:flex md:min-h-[620px]"
    >
      <PageContainer className="flex flex-col gap-10 md:flex-1">
        <RoleTabList />
        <div className="flex flex-col gap-10 md:my-auto lg:flex-row lg:items-center lg:justify-between">
          <div className="reveal-on-load flex min-w-0 flex-col items-start gap-5">
            <h1
              id="creator-hero-title"
              className="text-3xl leading-tight font-semibold tracking-tight text-neutral-900 md:text-[44px] md:leading-[1.28] md:whitespace-pre-line"
            >
              {t.rich('title', {
                brand: (chunks) => <span className="text-accent">{chunks}</span>,
              })}
            </h1>
            <p className="text-base leading-relaxed text-neutral-600 md:text-[17px] md:whitespace-pre-line">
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
                <p className="text-sm text-neutral-600">{t('prelaunchNote')}</p>
              </div>
            ) : (
              <Link
                href="/jobs"
                className={buttonStyles({
                  className:
                    'mt-2 border-brand-light text-[15px] text-brand-deep hover:border-accent hover:bg-neutral-0',
                })}
              >
                {t('primary')}
                <ArrowRight aria-hidden size={16} strokeWidth={1.5} />
              </Link>
            )}
          </div>
          <HeroIllustration />
        </div>
      </PageContainer>
    </section>
  );
}
