import type { Metadata } from 'next';
import { Suspense } from 'react';

import { MfaSetupSkeleton } from '@/pages/mfa-setup';
import { MfaChallengePage } from '@/pages/mfa-challenge';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<MfaSetupSkeleton />}>
      <MfaChallengePage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
