import type { Metadata } from 'next';
import { Suspense } from 'react';

import { ManagerProfilePage, ManagerProfileSkeleton } from '@/pages/manager-profile';
import { listMockManagerIds } from '@/entities/manager';
import { getManagerProfile } from '@/entities/manager/server';

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

// 매니저 프로필은 검색엔진에 올리지 않는다 (ADR-0010). 5단계에서 ISR 로 바꾼다.
export function generateStaticParams() {
  return listMockManagerIds().map((id) => ({ id }));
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
