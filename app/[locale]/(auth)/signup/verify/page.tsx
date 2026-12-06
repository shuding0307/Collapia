import type { Metadata } from 'next';
import { Suspense } from 'react';

import { SignupVerifyPage } from '@/pages/signup-verify';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={null}>
      <SignupVerifyPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
