import type { Metadata } from 'next';
import { Suspense } from 'react';

import { MfaSetupPage, MfaSetupSkeleton } from '@/pages/mfa-setup';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// 2단계 인증 등록은 로그인한 본인만 쓰고 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<MfaSetupSkeleton />}>
      <MfaSetupPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
