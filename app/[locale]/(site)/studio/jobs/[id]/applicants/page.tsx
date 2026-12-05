import type { Metadata } from 'next';
import { Suspense } from 'react';

import { listMockJobIds } from '@/entities/job';
import { ApplicantsPage, ApplicantsSkeleton } from '@/pages/applicants';

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

// 지원자 관리는 그 브랜드의 회사·매니저만 보고 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export function generateStaticParams() {
  return listMockJobIds().map((id) => ({ id }));
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<ApplicantsSkeleton />}>
      <ApplicantsPage params={params} />
    </Suspense>
  );
}
