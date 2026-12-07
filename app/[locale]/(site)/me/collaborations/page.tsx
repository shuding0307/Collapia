import type { Metadata } from 'next';
import { Suspense } from 'react';

import { MyCollaborationsPage, MyCollaborationsSkeleton } from '@/pages/my-collaborations';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// 내 협업은 본인만 보고 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<MyCollaborationsSkeleton />}>
      <MyCollaborationsPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
