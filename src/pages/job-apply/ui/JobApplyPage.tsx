import { ArrowLeft, Check } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import {
  ApplyForm,
  ApplyMessageField,
  ApplyQuestionField,
  ApplySection,
  MAX_PORTFOLIO_ITEMS,
  PortfolioPicker,
  SampleLinkField,
} from '@/features/apply-to-job';
import { getMyApplicationForJob } from '@/entities/application/server';
import { CreatorSummaryCard } from '@/entities/creator';
import { getMyCreatorSummary, getMyPortfolioItems } from '@/entities/creator/server';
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

  const [t, creator, portfolio] = await Promise.all([
    getTranslations('apply'),
    getMyCreatorSummary(viewer?.id ?? ''),
    getMyPortfolioItems(viewer?.id ?? ''),
  ]);
  if (!creator) redirect({ href: '/onboarding', locale: typedLocale });
  if (!creator) return null;
  // 샘플 섹션은 공고가 샘플을 필수로 정했을 때만 있어서 뒤 번호가 하나씩 당겨진다.
  const questionsNumber = job.sampleRequired ? 4 : 3;

  const stepOne = (
    <>
      <ApplySection id="apply-profile" number={1} title={t('profile.title')}>
        <CreatorSummaryCard
          creator={creator}
          trailing={
            <Badge icon={<Check aria-hidden size={12} strokeWidth={1.5} />} className="shrink-0">
              {t('profile.auto')}
            </Badge>
          }
        />
        <p className="text-sm text-neutral-500">{t('profile.hint')}</p>
      </ApplySection>

      <ApplySection
        id="apply-portfolio"
        number={2}
        title={t('portfolio.title')}
        aside={
          <span className="text-sm font-normal text-neutral-500">
            {/* 샘플 영상이 필수가 아닌 공고는 포트폴리오 영상 고르기가 선택이다 */}
            {!job.sampleRequired && `${t('portfolio.optional')} `}
            {t('portfolio.max', { max: MAX_PORTFOLIO_ITEMS })}
          </span>
        }
      >
        <PortfolioPicker items={portfolio} />
      </ApplySection>

      {job.sampleRequired && (
        <ApplySection
          id="apply-sample"
          number={3}
          title={t('sample.title')}
          aside={<Badge tone="accent">{t('sample.required')}</Badge>}
        >
          <SampleLinkField />
        </ApplySection>
      )}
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
