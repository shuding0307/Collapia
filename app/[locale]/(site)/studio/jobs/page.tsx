import type { Metadata } from 'next';
import { Suspense } from 'react';

import { ApplicantsSkeleton, StudioJobsPage } from '@/pages/applicants';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// 공고 목록은 로그인한 회사·매니저마다 다르고 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<ApplicantsSkeleton />}>
      <StudioJobsPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
