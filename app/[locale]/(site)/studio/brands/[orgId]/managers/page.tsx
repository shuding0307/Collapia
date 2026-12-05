import type { Metadata } from 'next';
import { Suspense } from 'react';

import { listMockOrgIds } from '@/entities/org';
import { OrgManagersPage, OrgManagersSkeleton } from '@/pages/org-managers';

interface Props {
  params: Promise<{ locale: string; orgId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// 매니저 관리는 브랜드 owner·admin 만 보고 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export function generateStaticParams() {
  return listMockOrgIds().map((orgId) => ({ orgId }));
}

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<OrgManagersSkeleton />}>
      <OrgManagersPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
