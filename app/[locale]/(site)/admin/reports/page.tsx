import type { Metadata } from 'next';
import { Suspense } from 'react';

import { AdminReportsPage, AdminReportsSkeleton } from '@/pages/admin-reports';

interface Props {
  params: Promise<{ locale: string }>;
}

// 관리자 화면은 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<AdminReportsSkeleton />}>
      <AdminReportsPage params={params} />
    </Suspense>
  );
}
