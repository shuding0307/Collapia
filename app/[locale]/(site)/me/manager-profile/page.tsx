import type { Metadata } from 'next';
import { Suspense } from 'react';

import { ManagerProfileEditPage, ManagerProfileEditSkeleton } from '@/pages/manager-profile-edit';

interface Props {
  params: Promise<{ locale: string }>;
}

// 본인만 보는 화면이라 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<ManagerProfileEditSkeleton />}>
      <ManagerProfileEditPage params={params} />
    </Suspense>
  );
}
