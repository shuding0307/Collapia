import { getTranslations, setRequestLocale } from 'next-intl/server';

import { ManagerProfileEditor } from '@/features/edit-manager-profile';
import { getManagerProfile } from '@/entities/manager/server';
import { getViewer } from '@/entities/viewer';
import { Link, redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { buttonStyles, PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
}

// 04 내 매니저 프로필 편집. 매니저만 들어올 수 있다. params · 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function ManagerProfileEditPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const typedLocale = locale as Locale;

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/me/manager-profile'), locale: typedLocale });
  if (viewer?.role !== 'manager') redirect({ href: '/', locale: typedLocale });
  if (!viewer) return null;

  const [t, manager] = await Promise.all([
    getTranslations('editManagerProfile'),
    getManagerProfile(viewer.id),
  ]);
  if (!manager) redirect({ href: '/', locale: typedLocale });
  if (!manager) return null;

  return (
    <PageContainer size="medium" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-neutral-900">{t('pageTitle')}</h1>
        <Link href={viewer.profileHref ?? '/'} className={buttonStyles()}>
          {t('viewProfile')}
        </Link>
      </div>
      <ManagerProfileEditor manager={manager} />
    </PageContainer>
  );
}
