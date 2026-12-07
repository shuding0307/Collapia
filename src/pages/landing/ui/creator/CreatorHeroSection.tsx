import { getTranslations } from 'next-intl/server';

import { isPrelaunchMode, PRE_REGISTER_PATHS } from '@/shared/config/prelaunch';
import { Link } from '@/shared/i18n';
import { buttonStyles, PageContainer } from '@/shared/ui';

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
      className={isLead ? 'pt-8 pb-16 break-keep md:pb-20' : 'py-16 break-keep md:py-24'}
    >
      <PageContainer className="flex flex-col gap-6">
        <Heading
          id="creator-hero-title"
          className="max-w-3xl text-3xl leading-tight font-semibold tracking-tight text-neutral-900 md:text-5xl md:leading-tight"
        >
          {t('title')}
        </Heading>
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
