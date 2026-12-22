import { ArrowLeft } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { JobActionBar, JobActionCard } from '@/widgets/job-action-panel';
import { JobViewRecorder } from '@/features/record-job-view';
import { JobTranslationProvider } from '@/features/translate-job-content';
import { JobSummaryList } from '@/entities/job';
import { getJobById, isJobHidden } from '@/entities/job/server';
import { Link, type Locale } from '@/shared/i18n';
import { EmptyState, Notice, PageContainer } from '@/shared/ui';

import { JobBriefCard } from './JobBriefCard';
import { JobAttachments } from './JobAttachments';
import { JobHeader } from './JobHeader';

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

// 09 공고 상세. params 는 URL 데이터라 호출하는 쪽의 <Suspense> 안에서 읽는다. 보는 사람에 따라 달라지는 버튼은 한 번 더 Suspense 로 나눈다.
export async function JobDetailPage({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale as Locale);
  const [job, t] = await Promise.all([getJobById(id), getTranslations('jobDetail')]);
  // 숨긴 공고는 보는 사람 대부분에게 행이 안 보인다. 없는 공고(404)와 나눠서 안내한다
  const isHiddenForViewer = !job && (await isJobHidden(id));
  if (!job && !isHiddenForViewer) notFound();

  const back = (
    <Link
      href="/jobs"
      className="inline-flex items-center gap-1.5 self-start text-sm text-neutral-600 underline-offset-2 hover:text-neutral-900 hover:underline"
    >
      <ArrowLeft aria-hidden size={16} strokeWidth={1.5} />
      {t('back')}
    </Link>
  );

  if (!job) {
    return (
      <PageContainer className="flex flex-col gap-4">
        {back}
        <EmptyState title={t('hidden.title')} description={t('hidden.description')} />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="flex flex-col gap-4">
      {back}
      {job.isHidden && <Notice tone="warning">{t('hidden.notice')}</Notice>}
      {job.moderation && (
        <Notice tone="warning">
          {job.moderation.message
            ? t(`moderation.${job.moderation.kind}`, { message: job.moderation.message })
            : null}
          {job.moderation.kind === 'editRequested' && <> {t('moderation.guide')}</>}
        </Notice>
      )}

      <JobTranslationProvider>
        <div className="grid items-start gap-4 md:gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="flex min-w-0 flex-col gap-4 md:gap-6">
            <JobHeader job={job} />
            <JobSummaryList job={job} />
            {/* 샘플 영상이 필수인 공고는 지원 전에 눈에 띄게 알린다 (PC · 모바일 공통) */}
            {job.sampleRequired && (
              <Notice tone="warning" title={t('sampleBanner')}>
                {t('side.sampleNotice')}
              </Notice>
            )}
            <JobBriefCard job={job} />
            <Suspense fallback={null}>
              <JobAttachments jobId={job.id} />
            </Suspense>
            {/* 중개 플랫폼 안내는 맨 아래 (2026-12-18). 지원서 질문은 공고 페이지에 보이지 않고 지원할 때만 나온다 */}
            <Notice>{t('partyNotice')}</Notice>
          </div>
          <JobActionCard job={job} />
        </div>
      </JobTranslationProvider>

      <JobActionBar job={job} />
      <JobViewRecorder jobId={job.id} />
    </PageContainer>
  );
}
