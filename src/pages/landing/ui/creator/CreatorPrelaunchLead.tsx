import { getTranslations } from 'next-intl/server';

import { PRE_REGISTER_PATHS } from '@/shared/config/prelaunch';
import { Link } from '@/shared/i18n';
import { buttonStyles } from '@/shared/ui';

import { LandingSection } from '../LandingSection';

// 사전 신청 모드에서 탭 바로 아래에 두는 첫 섹션. 페이지 제목(h1)을 맡는다.
export async function CreatorPrelaunchLead() {
  const t = await getTranslations('landing.creator.cta');

  return (
    <LandingSection id="creator-cta" tone="surface" className="mt-8">
      <div className="flex flex-col items-center gap-8 text-center">
        <div className="flex max-w-2xl flex-col gap-2">
          <h1
            id="creator-cta-title"
            className="text-3xl leading-tight font-semibold tracking-tight text-neutral-900 md:text-4xl"
          >
            {t('title')}
          </h1>
          <p className="leading-relaxed text-neutral-600">{t('prelaunchDescription')}</p>
        </div>
        <Link
          href={PRE_REGISTER_PATHS.creator}
          className={buttonStyles({ variant: 'primary', size: 'lg' })}
        >
          {t('preRegister')}
        </Link>
      </div>
    </LandingSection>
  );
}
