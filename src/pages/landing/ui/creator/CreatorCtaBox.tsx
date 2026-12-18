import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { isPrelaunchMode, PRE_REGISTER_PATHS } from '@/shared/config/prelaunch';
import { Link } from '@/shared/i18n';
import { buttonStyles, Card } from '@/shared/ui';

export async function CreatorCtaBox() {
  const t = await getTranslations('landing.creator.cta');

  return (
    <Card
      as="section"
      aria-labelledby="creator-cta-title"
      className="flex flex-col gap-5 rounded-2xl md:px-8 md:py-7 lg:flex-row lg:items-center lg:justify-between"
    >
      <div className="flex flex-col gap-1.5">
        <h2 id="creator-cta-title" className="text-2xl font-semibold text-neutral-900">
          {t('title')}
        </h2>
        <p className="text-[15px] leading-relaxed text-neutral-600">{t('description')}</p>
      </div>
      <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
        {isPrelaunchMode() ? (
          <Link
            href={PRE_REGISTER_PATHS.creator}
            className={buttonStyles({ variant: 'primary', className: 'h-12 px-5 text-base' })}
          >
            {t('preRegister')}
          </Link>
        ) : (
          <>
            <Link
              href="/jobs"
              className={buttonStyles({ variant: 'primary', className: 'h-12 px-5 text-base' })}
            >
              {t('primary')}
              <ArrowRight aria-hidden size={16} strokeWidth={1.5} />
            </Link>
            <Link href="/signup" className={buttonStyles({ className: 'h-12 px-5 text-base' })}>
              {t('secondary')}
            </Link>
          </>
        )}
      </div>
    </Card>
  );
}
