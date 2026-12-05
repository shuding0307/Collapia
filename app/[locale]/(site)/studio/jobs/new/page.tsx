import type { Metadata } from 'next';
import { Suspense } from 'react';

import { JobCreatePage, JobCreateSkeleton } from '@/pages/job-create';

interface Props {
  params: Promise<{ locale: string }>;
}

// 회사·매니저 작업 화면이라 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<JobCreateSkeleton />}>
      <JobCreatePage params={params} />
    </Suspense>
  );
}
