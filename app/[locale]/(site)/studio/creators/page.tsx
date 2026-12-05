import type { Metadata } from 'next';
import { Suspense } from 'react';

import { CreatorManagementPage, CreatorManagementSkeleton } from '@/pages/creator-management';

interface Props {
  params: Promise<{ locale: string }>;
}

// 크리에이터 관리는 그 브랜드의 회사·매니저만 보고 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<CreatorManagementSkeleton />}>
      <CreatorManagementPage params={params} />
    </Suspense>
  );
}
