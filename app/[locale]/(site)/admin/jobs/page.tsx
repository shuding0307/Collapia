import type { Metadata } from 'next';
import { Suspense } from 'react';

import { AdminJobsPage, AdminJobsSkeleton } from '@/pages/admin-jobs';

interface Props {
  params: Promise<{ locale: string }>;
}

// 관리자 화면은 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<AdminJobsSkeleton />}>
      <AdminJobsPage params={params} />
    </Suspense>
  );
}
