import type { Metadata } from 'next';
import { Suspense } from 'react';

import { JobDetailPage, JobDetailSkeleton } from '@/pages/job-detail';
import { listMockJobIds } from '@/entities/job';
import { getJobMeta } from '@/entities/job/server';
import { pageMetadata, snippet } from '@/shared/lib';

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

// 5단계에서 ISR + revalidateTag('job:{id}') 로 바꾼다. 목업은 가짜 공고 id 를 미리 만들어 둔다.
export function generateStaticParams() {
  return listMockJobIds().map((id) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, locale } = await params;
  const job = await getJobMeta(id, locale);
  if (!job) return {};
  return pageMetadata({
    locale,
    path: `/jobs/${id}`,
    title: `${job.title} · ${job.orgName}`,
    description: snippet(job.brief) || undefined,
  });
}

// params 는 Suspense 안의 자식이 읽는다 (Partial Prefetching 의 App Shell 을 링크마다 공유하기 위해).
export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<JobDetailSkeleton />}>
      <JobDetailPage params={params} />
    </Suspense>
  );
}
