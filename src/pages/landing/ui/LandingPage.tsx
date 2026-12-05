import { getTranslations } from 'next-intl/server';

import { Link } from '@/shared/i18n';
import { buttonStyles, PageContainer } from '@/shared/ui';

// 랜딩은 와이어프레임에 아직 화면이 없어 소개 문구와 이동 버튼만 둔다 (10단계 출시 준비에서 채운다).
export async function LandingPage() {
  const t = await getTranslations('landing');

  return (
    <PageContainer size="medium" className="flex flex-col gap-6 py-24">
      <h1 className="text-3xl font-semibold text-neutral-900">{t('title')}</h1>
      <p className="text-neutral-600">{t('description')}</p>
      <div className="flex gap-2">
        <Link href="/jobs" className={buttonStyles({ variant: 'primary' })}>
          {t('browseJobs')}
        </Link>
        <Link href="/brands" className={buttonStyles()}>
          {t('browseBrands')}
        </Link>
      </div>
    </PageContainer>
  );
}
