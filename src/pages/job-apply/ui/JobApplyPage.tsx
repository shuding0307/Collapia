import { ArrowLeft, Check } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import {
  ApplyForm,
  ApplyMessageField,
  ApplyQuestionField,
  ApplySection,
  SampleLinkField,
} from '@/features/apply-to-job';
import { getMyApplicationForJob } from '@/entities/application/server';
import { CreatorSummaryCard } from '@/entities/creator';
import { getMyCreatorSummary } from '@/entities/creator/server';
import { getJobById } from '@/entities/job/server';
import { getViewer } from '@/entities/viewer';
import { Link, redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { Badge, PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

// 10 지원하기. 크리에이터만 들어올 수 있고, 지원할 수 없는 상태면 공고 상세나 내 지원 현황으로 돌려보낸다.
export async function JobApplyPage({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale as Locale);
  const typedLocale = locale as Locale;
  const jobHref = `/jobs/${id}`;

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref(`/jobs/${id}/apply`), locale: typedLocale });
  if (viewer?.role !== 'creator') redirect({ href: jobHref, locale: typedLocale });

  const job = await getJobById(id);
  if (!job) notFound();
  if (job.status !== 'open') redirect({ href: jobHref, locale: typedLocale });

  const application = await getMyApplicationForJob(viewer?.id ?? '', id);
  if (application && ['applied', 'reviewing', 'selected'].includes(application.status)) {
    redirect({ href: '/me/applications', locale: typedLocale });
  }
  if (application?.status === 'rejected') redirect({ href: jobHref, locale: typedLocale });

  const [t, creator] = await Promise.all([
    getTranslations('apply'),
    getMyCreatorSummary(viewer?.id ?? ''),
  ]);
  if (!creator) redirect({ href: '/onboarding', locale: typedLocale });
  if (!creator) return null;
  // 1단계 구역은 순서대로 번호를 자동으로 매긴다. 샘플 구역은 공고가 샘플을 필수로 정했을 때만 들어가서
  // 구역이 늘거나 줄어도 번호를 손으로 고치지 않는다. 2단계(질문)는 그다음 번호다.
  const stepOneSections = [
    {
      id: 'apply-profile',
      title: t('profile.title'),
      aside: undefined,
      body: (
        <>
          <CreatorSummaryCard
            creator={creator}
            trailing={
              <Badge icon={<Check aria-hidden size={12} strokeWidth={1.5} />} className="shrink-0">
                {t('profile.auto')}
              </Badge>
            }
          />
          <p className="text-sm text-neutral-500">{t('profile.hint')}</p>
        </>
      ),
    },
    ...(job.sampleRequired
      ? [
          {
            id: 'apply-sample',
            title: t('sample.title'),
            aside: <Badge tone="accent">{t('sample.required')}</Badge>,
            body: <SampleLinkField />,
          },
        ]
      : []),
  ];
  const questionsNumber = stepOneSections.length + 1;

  const stepOne = (
    <>
      {stepOneSections.map((section, index) => (
        <ApplySection
          key={section.id}
          id={section.id}
          number={index + 1}
          title={section.title}
          aside={section.aside}
        >
          {section.body}
        </ApplySection>
      ))}
    </>
  );

  const stepTwo = (
    <ApplySection
      id="apply-questions"
      number={questionsNumber}
      title={
        job.questions.length > 0 ? t('questions.title', { org: job.org.name }) : t('message.title')
      }
      aside={
        job.questions.length > 0 ? (
          <span className="text-sm font-normal text-neutral-500">{t('questions.hint')}</span>
        ) : undefined
      }
    >
      {job.questions.map((question, index) => (
        <ApplyQuestionField key={question.id} question={question} number={index + 1} />
      ))}
      <ApplyMessageField />
    </ApplySection>
  );

  return (
    <PageContainer size="medium" className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Link
          href={jobHref}
          className="inline-flex items-center gap-1.5 self-start text-sm text-neutral-600 underline-offset-2 hover:text-neutral-900 hover:underline"
        >
          <ArrowLeft aria-hidden size={16} strokeWidth={1.5} />
          {t('backToJob')}
        </Link>
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
          <p className="text-sm text-neutral-600">{job.title}</p>
          <p className="text-sm text-neutral-500">
            {job.org.name}
            {job.managerName && ` · ${t('manager', { name: job.managerName })}`}
          </p>
        </div>
      </div>
      <ApplyForm jobId={job.id} backHref={jobHref} stepOne={stepOne} stepTwo={stepTwo} />
    </PageContainer>
  );
}
