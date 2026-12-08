import { getTranslations, setRequestLocale } from 'next-intl/server';

import { listNotifications } from '@/entities/notification/server';
import { getViewer } from '@/entities/viewer';
import { Link, redirect, type Locale } from '@/shared/i18n';
import { PageContainer, PageHeader, buttonStyles } from '@/shared/ui';

import { NotificationList } from './NotificationList';

interface Props {
  params: Promise<{ locale: string }>;
}

// 서비스 안 알림 센터 (spec/notifications.md). 본인 알림만. 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function NotificationsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  const viewer = await getViewer();
  if (!viewer) redirect({ href: '/login?next=/me/notifications', locale: locale as Locale });
  if (viewer?.role === 'admin') redirect({ href: '/admin', locale: locale as Locale });
  if (!viewer) return null;

  const [t, notifications] = await Promise.all([
    getTranslations('notifications'),
    listNotifications(viewer.id),
  ]);

  return (
    <PageContainer size="medium" className="flex flex-col gap-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        action={
          <Link
            href="/me/settings/notifications"
            className={buttonStyles({ variant: 'ghost', size: 'sm' })}
          >
            {t('settings')}
          </Link>
        }
      />
      <NotificationList notifications={notifications} />
    </PageContainer>
  );
}
