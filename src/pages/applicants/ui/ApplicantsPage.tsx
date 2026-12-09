import { ArrowLeft } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { listApplicants } from '@/entities/applicant/server';
import { getJobById, listOrgJobs } from '@/entities/job/server';
import { getBrandIdentity } from '@/entities/collaboration/server';
import { getOrganizationBySlug } from '@/entities/org/server';
import { getViewer } from '@/entities/viewer';
import { ApplicantJobSelect } from '@/features/filter-applicants';
import { Link, redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { buttonStyles, PageContainer } from '@/shared/ui';
import { ApplicantBoard } from '@/widgets/applicant-board';

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

// 13 지원자 관리. 그 공고 브랜드의 회사·매니저만 들어올 수 있다. params · 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function ApplicantsPage({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale as Locale);
  const typedLocale = locale as Locale;

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref(`/studio/jobs/${id}/applicants`), locale: typedLocale });
  // 회사·매니저(그 공고 브랜드 멤버)는 관리하고, 관리자는 보기만 한다. 크리에이터는 들어올 수 없다.
  const isAdmin = viewer?.role === 'admin';
  if (viewer?.role !== 'company' && viewer?.role !== 'manager' && !isAdmin) {
    redirect({ href: '/', locale: typedLocale });
  }
  if (!viewer) return null;

  const job = await getJobById(id);
  if (!job) notFound();
  if (!isAdmin && !viewer.orgs.some((org) => org.slug === job.org.slug)) {
    redirect({ href: '/studio/jobs', locale: typedLocale });
  }

  const orgs = await Promise.all(viewer.orgs.map((item) => getOrganizationBySlug(item.slug)));
  const [t, identity, applicants, jobLists] = await Promise.all([
    getTranslations('applicants'),
    getBrandIdentity(job.org.slug),
    listApplicants(job.id, viewer.id),
    Promise.all(orgs.map((org) => (org ? listOrgJobs(org.id) : []))),
  ]);
  // 관리자는 브랜드에 속하지 않아서 지금 보는 공고만 고를 수 있다.
  const jobOptions = isAdmin
    ? [{ id: job.id, title: job.title, applicantCount: job.applicantCount }]
    : jobLists.flat().map((item) => ({
        id: item.id,
        title: item.title,
        applicantCount: item.applicantCount,
      }));

  return (
    <PageContainer className="flex flex-col gap-6">
      <Link
        href={`/jobs/${job.id}`}
        className="inline-flex w-fit items-center gap-1 text-sm text-neutral-600 underline underline-offset-4 hover:text-neutral-900"
      >
        <ArrowLeft aria-hidden size={14} strokeWidth={1.5} />
        {t('backToJobs')}
      </Link>
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-neutral-600">
            {job.managerName
              ? t('orgWithManager', { org: job.org.name, name: job.managerName })
              : job.org.name}
          </p>
          <h1 className="text-2xl font-semibold text-neutral-900">{job.title}</h1>
        </div>
        <div className="flex flex-col gap-2 md:flex-row">
          <ApplicantJobSelect currentJobId={job.id} jobs={jobOptions} />
          {!isAdmin && (
            <Link href="/creators" className={buttonStyles()}>
              {t('suggest')}
            </Link>
          )}
        </div>
      </div>
      <ApplicantBoard
        key={job.id}
        jobId={job.id}
        headcount={job.headcount}
        deadline={job.deadline}
        initialApplicants={applicants}
        readOnly={isAdmin}
        org={{ slug: job.org.slug, name: job.org.name, hasIdentity: identity !== null }}
      />
    </PageContainer>
  );
}
