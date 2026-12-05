import type { Metadata } from 'next';
import { Suspense } from 'react';

import { MyCollaborationPage, MyCollaborationsSkeleton } from '@/pages/my-collaborations';

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

export const metadata: Metadata = { robots: { index: false } };

// params 는 Suspense 안의 자식이 읽는다.
export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<MyCollaborationsSkeleton />}>
      <MyCollaborationPage params={params} />
    </Suspense>
  );
}
