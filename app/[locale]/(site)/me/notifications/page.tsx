import type { Metadata } from 'next';
import { Suspense } from 'react';

import { NotificationsPage, NotificationsSkeleton } from '@/pages/notifications';

interface Props {
  params: Promise<{ locale: string }>;
}

// 알림은 본인만 보고 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<NotificationsSkeleton />}>
      <NotificationsPage params={params} />
    </Suspense>
  );
}
