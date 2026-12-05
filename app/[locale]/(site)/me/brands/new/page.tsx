import type { Metadata } from 'next';
import { Suspense } from 'react';

import { NewBrandPage, NewBrandSkeleton } from '@/pages/new-brand';

interface Props {
  params: Promise<{ locale: string }>;
}

export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<NewBrandSkeleton />}>
      <NewBrandPage params={params} />
    </Suspense>
  );
}
