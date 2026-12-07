import type { Metadata } from 'next';
import { Suspense } from 'react';

import { listMockOrgIds } from '@/entities/org';
import { BrandSettingsPage, BrandSettingsSkeleton } from '@/pages/brand-settings';

interface Props {
  params: Promise<{ locale: string; orgId: string }>;
}

// 브랜드 설정은 그 브랜드의 멤버만 보고 색인하지 않는다.
export const metadata: Metadata = { robots: { index: false } };

export function generateStaticParams() {
  return listMockOrgIds().map((orgId) => ({ orgId }));
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<BrandSettingsSkeleton />}>
      <BrandSettingsPage params={params} />
    </Suspense>
  );
}
