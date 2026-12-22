import type { Metadata } from 'next';
import { Suspense } from 'react';

import { BrandPage, BrandPageSkeleton } from '@/pages/brand-page';
import { getOrganizationMeta } from '@/entities/org/server';
import { pageMetadata, snippet } from '@/shared/lib';

interface Props {
  params: Promise<{ locale: string; slug: string }>;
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
