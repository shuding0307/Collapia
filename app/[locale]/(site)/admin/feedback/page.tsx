import type { Metadata } from 'next';
import { Suspense } from 'react';

import { AdminFeedbackPage, AdminFeedbackSkeleton } from '@/pages/admin-feedback';

interface Props {
  params: Promise<{ locale: string }>;
}

// 관리자 화면은 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<AdminFeedbackSkeleton />}>
      <AdminFeedbackPage params={params} />
    </Suspense>
  );
}
