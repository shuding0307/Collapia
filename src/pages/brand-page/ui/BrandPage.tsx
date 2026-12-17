import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { ReportButton } from '@/features/report-content';
import { OrgManagersAdmin, OrgMemberActions } from '@/widgets/org-members';
import { OrgManagersCard, OrgProfileHeader, OrgReviews } from '@/entities/org';
import { getOrganizationBySlug, listOrgReviews } from '@/entities/org/server';
import { JobListRow } from '@/entities/job';
import { listOrgJobs } from '@/entities/job/server';
import { REVIEWS_ENABLED } from '@/shared/config/features';
import type { Locale } from '@/shared/i18n';
import { Card, PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string; slug: string }>;
}

// 03 브랜드 페이지. 브랜드 정보·공고·후기는 누구에게나 같아서 정적으로 두고, 멤버에게만 보이는 버튼은 Suspense 안에서 그린다.
export async function BrandPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale as Locale);

  const org = await getOrganizationBySlug(slug);
  if (!org) notFound();

  const [t, tReviews, jobs, reviews] = await Promise.all([
    getTranslations('brandPage'),
    getTranslations('org.reviews'),
    listOrgJobs(org.id),
    REVIEWS_ENABLED ? listOrgReviews(org.id) : null,
  ]);

  return (
    <PageContainer className="flex flex-col gap-6">
      <OrgProfileHeader
        org={org}
        openJobCount={jobs.length}
        actions={
          <Suspense fallback={null}>
            <OrgMemberActions org={org} />
          </Suspense>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card
          as="section"
          aria-labelledby="org-jobs-title"
          className="flex flex-col gap-2 p-5 md:p-6"
        >
          <h2 id="org-jobs-title" className="text-lg font-semibold text-neutral-900">
            {t('openJobs.title')}
          </h2>
          {jobs.length === 0 ? (
            <p className="py-4 text-sm text-neutral-500">{t('openJobs.empty')}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-neutral-200">
              {jobs.map((job) => (
                <li key={job.id}>
                  <JobListRow job={job} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <OrgManagersCard
          managers={org.managers}
          footer={
            <Suspense fallback={null}>
              <OrgManagersAdmin org={org} />
            </Suspense>
          }
        />
      </div>

      {reviews && (
        <OrgReviews
          summary={reviews}
          renderReport={(reviewId) => (
            <ReportButton
              target={{ type: 'review', id: reviewId }}
              className="self-start text-xs text-neutral-500 underline underline-offset-2 hover:text-neutral-900"
            >
              {tReviews('report')}
            </ReportButton>
          )}
        />
      )}
    </PageContainer>
  );
}
