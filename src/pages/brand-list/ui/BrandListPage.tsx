import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { BrandListResults, type BrandListSearchParams } from './BrandListResults';
import { BrandListSkeleton } from './BrandListSkeleton';

import { LinkTabs, PageContainer } from '@/shared/ui';

interface Props {
  searchParams: Promise<BrandListSearchParams>;
}

// 17 브랜드 둘러보기. 누구나 볼 수 있다. 탭은 정적으로 두고, 쿼리(필터·페이지)를 읽는 부분만 Suspense 로 감싼다.
export async function BrandListPage({ searchParams }: Props) {
  const t = await getTranslations('jobList');

  return (
    <PageContainer className="flex flex-col gap-6">
      <h1 className="sr-only">{t('tabs.brands')}</h1>
      <LinkTabs
        label={t('tabs.label')}
        activeHref="/brands"
        items={[
          { href: '/jobs', label: t('tabs.jobs') },
          { href: '/brands', label: t('tabs.brands') },
        ]}
      />
      <Suspense fallback={<BrandListSkeleton />}>
        <BrandListResults searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
