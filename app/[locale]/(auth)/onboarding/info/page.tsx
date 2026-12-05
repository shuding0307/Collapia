import type { Metadata } from 'next';
import { Suspense } from 'react';

import { InfoPage, OnboardingSkeleton } from '@/pages/onboarding';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ role?: string | string[] }>;
}

export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<OnboardingSkeleton />}>
      <InfoPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
