import type { Metadata } from 'next';
import { Suspense } from 'react';

import {
  NotificationSettingsPage,
  NotificationSettingsSkeleton,
} from '@/pages/notification-settings';

interface Props {
  params: Promise<{ locale: string }>;
}

// 설정은 본인만 보고 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<NotificationSettingsSkeleton />}>
      <NotificationSettingsPage params={params} />
    </Suspense>
  );
}
