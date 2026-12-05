import type { Metadata } from 'next';
import { Suspense } from 'react';

import { ManagerBrandsPage, ManagerBrandsSkeleton } from '@/pages/manager-brands';

interface Props {
  params: Promise<{ locale: string }>;
}

// 브랜드 연결은 로그인한 매니저마다 다르고 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<ManagerBrandsSkeleton />}>
      <ManagerBrandsPage params={params} />
    </Suspense>
  );
}
