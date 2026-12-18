import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { isPrelaunchMode, PRE_REGISTER_PATHS } from '@/shared/config/prelaunch';
import { Link } from '@/shared/i18n';
import { cn } from '@/shared/lib';
import { buttonStyles, PageContainer } from '@/shared/ui';

import { RoleTabList } from '../LandingRoleTabs';
import { HeroIllustration } from './HeroIllustration';

interface Props {
  /** 사전 신청 모드에서는 맨 아래로 내려가서 h2 로 그린다 */
  isLead?: boolean;
}

export async function CreatorHeroSection({ isLead = true }: Props) {
  const Heading = isLead ? 'h1' : 'h2';
  const t = await getTranslations('landing.creator.hero');

  return (
    <section
      aria-labelledby="creator-hero-title"
      className={cn(
        'border-b border-neutral-200 bg-accent-subtle py-14 break-keep md:flex md:min-h-[620px] md:items-center',
        isLead && 'mt-6',
      )}
    >
      <PageContainer className="flex flex-col gap-10">
        {isLead && !isPrelaunchMode() && <RoleTabList />}
        <div className="flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">
          <div className="reveal-on-load flex min-w-0 flex-col items-start gap-5">
            <Heading
              id="creator-hero-title"
              className="text-3xl leading-tight font-semibold tracking-tight text-neutral-900 md:text-[44px] md:leading-[1.28] md:whitespace-pre-line"
            >
              {t.rich('title', {
                brand: (chunks) => <span className="text-accent">{chunks}</span>,
              })}
            </Heading>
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
