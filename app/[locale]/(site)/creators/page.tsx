import type { Metadata } from 'next';
import { Suspense } from 'react';

import { CreatorSearchPage, CreatorSearchSkeleton } from '@/pages/creator-search';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// 크리에이터 찾기는 인증된 회사·매니저만 보고 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<CreatorSearchSkeleton />}>
      <CreatorSearchPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
