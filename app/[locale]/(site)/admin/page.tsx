import type { Metadata } from 'next';
import { Suspense } from 'react';

import { AdminDashboardPage, AdminDashboardSkeleton } from '@/pages/admin-dashboard';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// 관리자 화면은 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<AdminDashboardSkeleton />}>
      <AdminDashboardPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
