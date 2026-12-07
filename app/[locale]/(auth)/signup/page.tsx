import type { Metadata } from 'next';
import { Suspense } from 'react';

import { SignupPage, SignupSkeleton } from '@/pages/signup';

interface Props {
  params: Promise<{ locale: string }>;
}

export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<SignupSkeleton />}>
      <SignupPage params={params} />
    </Suspense>
  );
}
