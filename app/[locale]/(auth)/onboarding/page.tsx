import type { Metadata } from 'next';
import { Suspense } from 'react';

import { OnboardingSkeleton, RoleSelectPage } from '@/pages/onboarding';

interface Props {
  params: Promise<{ locale: string }>;
}

export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<OnboardingSkeleton />}>
      <RoleSelectPage params={params} />
    </Suspense>
  );
}
