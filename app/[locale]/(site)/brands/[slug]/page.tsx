import type { Metadata } from 'next';
import { Suspense } from 'react';

import { BrandPage, BrandPageSkeleton } from '@/pages/brand-page';
import { listMockOrgSlugs } from '@/entities/org';
import { getOrganizationMeta } from '@/entities/org/server';
import { pageMetadata, snippet } from '@/shared/lib';

interface Props {
  params: Promise<{ locale: string; slug: string }>;
}

// 5단계에서 ISR + revalidateTag('org:{orgId}') 로 바꾼다. 목업은 가짜 브랜드 slug 를 미리 만들어 둔다.
export function generateStaticParams() {
  return listMockOrgSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale } = await params;
  const org = await getOrganizationMeta(slug);
  if (!org) return {};
  return pageMetadata({
    locale,
    path: `/brands/${slug}`,
    title: org.name,
    description: snippet(org.description) || undefined,
  });
}

// params 는 Suspense 안의 자식이 읽는다 (Partial Prefetching 의 App Shell 을 링크마다 공유하기 위해).
export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<BrandPageSkeleton />}>
      <BrandPage params={params} />
    </Suspense>
  );
}
