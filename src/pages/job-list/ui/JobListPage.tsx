import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { JobListResults } from './JobListResults';
import { JobListSkeleton } from './JobListSkeleton';
import type { JobListSearchParams } from './JobListResults';

import { LinkTabs, PageContainer } from '@/shared/ui';

interface Props {
  searchParams: Promise<JobListSearchParams>;
}

// 08 공고 검색. 탭은 정적으로 두고, 쿼리(필터·페이지)를 읽는 부분만 Suspense 로 감싼다.
export async function JobListPage({ searchParams }: Props) {
  const t = await getTranslations('jobList');

  return (
    <PageContainer className="flex flex-col gap-6">
      <h1 className="sr-only">{t('title')}</h1>
      <LinkTabs
        label={t('tabs.label')}
        activeHref="/jobs"
        items={[
          { href: '/jobs', label: t('tabs.jobs') },
          { href: '/brands', label: t('tabs.brands') },
        ]}
      />
      <Suspense fallback={<JobListSkeleton />}>
        <JobListResults searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
