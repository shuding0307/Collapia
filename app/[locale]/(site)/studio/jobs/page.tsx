import type { Metadata } from 'next';
import { Suspense } from 'react';

import { ApplicantsSkeleton, StudioJobsPage } from '@/pages/applicants';

interface Props {
  params: Promise<{ locale: string }>;
}

export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<ApplicantsSkeleton />}>
      <StudioJobsPage params={params} />
    </Suspense>
  );
}
