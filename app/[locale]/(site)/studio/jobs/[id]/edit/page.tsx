import type { Metadata } from 'next';
import { Suspense } from 'react';

import { listMockJobIds } from '@/entities/job';
import { JobCreateSkeleton, JobEditPage } from '@/pages/job-create';

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

// 회사·매니저 작업 화면이라 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export function generateStaticParams() {
  return listMockJobIds().map((id) => ({ id }));
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<JobCreateSkeleton />}>
      <JobEditPage params={params} />
    </Suspense>
  );
}
