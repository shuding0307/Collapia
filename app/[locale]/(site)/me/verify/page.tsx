import type { Metadata } from 'next';
import { Suspense } from 'react';

import { VerifyPage, VerifySkeleton } from '@/pages/verify';

interface Props {
  params: Promise<{ locale: string }>;
}

// 인증 신청은 로그인한 회사·매니저마다 다르고 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<VerifySkeleton />}>
      <VerifyPage params={params} />
    </Suspense>
  );
}
