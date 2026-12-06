import type { Metadata } from 'next';
import { Suspense } from 'react';

import { LoginPage, LoginSkeleton } from '@/pages/login';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<LoginSkeleton />}>
      <LoginPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
