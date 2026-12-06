import type { Metadata } from 'next';
import { Suspense } from 'react';

import { listMockCreatorHandles } from '@/entities/creator';
import { getCreatorMeta } from '@/entities/creator/server';
import { CreatorPublicPage, CreatorPublicSkeleton } from '@/pages/creator-public';

interface Props {
  params: Promise<{ locale: string; handle: string }>;
}

export function generateStaticParams() {
  return listMockCreatorHandles().map((handle) => ({ handle }));
}

// 검색엔진에는 기본 정보만 보이고, 크리에이터가 검색 노출을 끄면 색인하지 않는다 (ADR-0010).
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profile = await getCreatorMeta((await params).handle);
  return {
    title: profile?.displayName,
    description: profile?.headline,
    robots: { index: Boolean(profile?.searchIndexable) },
  };
}

// params 는 Suspense 안의 자식이 읽는다 (Partial Prefetching 의 App Shell 을 링크마다 공유하기 위해).
export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<CreatorPublicSkeleton />}>
      <CreatorPublicPage params={params} />
    </Suspense>
  );
}
