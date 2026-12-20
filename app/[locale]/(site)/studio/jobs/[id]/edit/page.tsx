import type { Metadata } from 'next';
import { Suspense } from 'react';

import { JobCreateSkeleton, JobEditPage } from '@/pages/job-create';

interface Props {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// 회사·매니저 작업 화면이라 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<JobCreateSkeleton />}>
      <JobEditPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
