import type { Metadata } from 'next';
import { Suspense } from 'react';

import { CreatorManagementPage, CreatorManagementSkeleton } from '@/pages/creator-management';

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

export const metadata: Metadata = { robots: { index: false } };

// 알림 링크로 들어오는 크리에이터 관리: 목록을 보여주고 그 협업의 상세 패널을 연다. params 는 Suspense 안의 자식이 읽는다.
export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<CreatorManagementSkeleton />}>
      <CreatorManagementPage params={params} />
    </Suspense>
  );
}
