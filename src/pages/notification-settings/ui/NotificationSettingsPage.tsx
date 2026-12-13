import { getTranslations, setRequestLocale } from 'next-intl/server';

import { getNotificationSettings } from '@/entities/notification-settings/server';
import { getViewer } from '@/entities/viewer';
import { PushNotificationCard } from '@/features/enable-web-push';
import { LocaleSwitch } from '@/features/switch-locale';
import { NotificationSettingsForm } from '@/features/update-notification-settings';
import { redirect, type Locale } from '@/shared/i18n';
import { Card, PageContainer, PageHeader, SectionHeading } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
}

// 설정: 알림 · 수신 동의, 푸시 알림, 언어 (프로필 메뉴의 "설정"). 관리자는 쓰지 않는다.
// 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function NotificationSettingsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  const viewer = await getViewer();
  if (!viewer)
    redirect({ href: '/login?next=/me/settings/notifications', locale: locale as Locale });
  if (viewer?.role === 'admin') redirect({ href: '/admin', locale: locale as Locale });
  if (!viewer) return null;

  const [t, settings] = await Promise.all([
    getTranslations('notificationSettings'),
    getNotificationSettings(viewer.id),
  ]);

  return (
    <PageContainer size="medium" className="flex flex-col gap-6">
      <PageHeader title={t('title')} description={t('subtitle')} />
      <NotificationSettingsForm initial={settings} />
      <PushNotificationCard />
      <Card
        as="section"
        aria-labelledby="settings-language"
        className="flex flex-col gap-3 p-5 md:p-6"
      >
        <SectionHeading
          title={<span id="settings-language">{t('language.title')}</span>}
          description={t('language.description')}
        />
        <div className="self-start">
          <LocaleSwitch />
        </div>
      </Card>
    </PageContainer>
  );
}
