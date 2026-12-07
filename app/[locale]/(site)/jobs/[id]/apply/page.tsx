import type { Metadata } from 'next';
import { Suspense } from 'react';

import { JobApplyPage, JobApplySkeleton } from '@/pages/job-apply';

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

// 지원 화면은 로그인한 사람마다 다르고 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<JobApplySkeleton />}>
      <JobApplyPage params={params} />
    </Suspense>
  );
}
