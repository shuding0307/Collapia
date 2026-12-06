import type { Metadata } from 'next';
import { Suspense } from 'react';

import { MyFeedbackPage, MyFeedbackSkeleton } from '@/pages/my-feedback';

interface Props {
  params: Promise<{ locale: string }>;
}

// 내가 보낸 의견은 본인만 보고 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<MyFeedbackSkeleton />}>
      <MyFeedbackPage params={params} />
    </Suspense>
  );
}
