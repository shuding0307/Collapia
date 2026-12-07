import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import {
  ManagerBrandsSection,
  ManagerEditButton,
  ManagerJobsSection,
  type ManagerBrandRow,
} from '@/widgets/manager-workspace';
import { listOrgJobs } from '@/entities/job/server';
import { getManagerById, ManagerProfileCard } from '@/entities/manager';
import { getOrganizationBySlug } from '@/entities/org/server';
import type { Locale } from '@/shared/i18n';
import { PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

// 미인증 브랜드가 동시에 게시할 수 있는 공고 수 (policy/brand-verification 미인증 브랜드 안전장치)
const UNVERIFIED_POST_LIMIT = 3;

// 04 매니저·에이전시 프로필. 프로필 정보는 누구에게나 같아서 정적으로 두고, 본인에게만 보이는 영역은 Suspense 안에서 그린다. params 도 Suspense 안에서 읽는다.
export async function ManagerProfilePage({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale as Locale);

  const manager = await getManagerById(id);
  if (!manager) notFound();

  const brands = (
    await Promise.all(
      manager.brands.map(async (link): Promise<ManagerBrandRow | null> => {
        const org = await getOrganizationBySlug(link.slug);
        if (!org) return null;
        return {
          slug: org.slug,
          name: org.name,
          industry: org.industry,
          isVerified: org.verification.isVerified,
          openJobCount: (await listOrgJobs(org.id)).length,
          status: link.status,
        };
      }),
    )
  ).filter((brand): brand is ManagerBrandRow => brand !== null);

  return (
    <PageContainer className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <ManagerProfileCard
        manager={manager}
        footer={
          <Suspense fallback={null}>
            <ManagerEditButton managerId={manager.id} />
          </Suspense>
        }
      />
      <div className="flex min-w-0 flex-col gap-6">
        <Suspense
          fallback={
            <div aria-hidden className="h-48 rounded-card border border-neutral-200 bg-neutral-0" />
          }
        >
          <ManagerBrandsSection
            managerId={manager.id}
            brands={brands}
            unverifiedLimit={UNVERIFIED_POST_LIMIT}
          />
        </Suspense>
        <Suspense fallback={null}>
          <ManagerJobsSection
            managerId={manager.id}
            managerName={manager.name}
            jobs={manager.jobs}
          />
        </Suspense>
      </div>
    </PageContainer>
  );
}
