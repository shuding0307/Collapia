import type { Metadata } from 'next';
import { Suspense } from 'react';

import { BrandPage, BrandPageSkeleton } from '@/pages/brand-page';
import { getOrganizationBySlug, listMockOrgSlugs } from '@/entities/org';

interface Props {
  params: Promise<{ locale: string; slug: string }>;
}

// 5단계에서 ISR + revalidateTag('org:{orgId}') 로 바꾼다. 목업은 가짜 브랜드 slug 를 미리 만들어 둔다.
export function generateStaticParams() {
  return listMockOrgSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const org = await getOrganizationBySlug((await params).slug);
  return org ? { title: org.name, description: org.description } : {};
}

// params 는 Suspense 안의 자식이 읽는다 (Partial Prefetching 의 App Shell 을 링크마다 공유하기 위해).
export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<BrandPageSkeleton />}>
      <BrandPage params={params} />
    </Suspense>
  );
}
