import type { Metadata } from 'next';
import { Suspense } from 'react';

import { BrandPendingPage, BrandPendingSkeleton } from '@/pages/brand-pending';

interface Props {
  params: Promise<{ locale: string }>;
}

// 합류 요청 상태는 로그인한 사람마다 다르고 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<BrandPendingSkeleton />}>
      <BrandPendingPage params={params} />
    </Suspense>
  );
}
