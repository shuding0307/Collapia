import type { Metadata } from 'next';
import { Suspense } from 'react';

import { ManagerProfilePage, ManagerProfileSkeleton } from '@/pages/manager-profile';
import { getManagerProfile } from '@/entities/manager/server';

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const manager = await getManagerProfile((await params).id);
  return { title: manager?.name, robots: { index: false } };
}

// params 는 Suspense 안의 자식이 읽는다 (Partial Prefetching 의 App Shell 을 링크마다 공유하기 위해).
export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<ManagerProfileSkeleton />}>
      <ManagerProfilePage params={params} />
    </Suspense>
  );
}
