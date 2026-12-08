import { getLocale, getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { Card, Notice, Tag } from '@/shared/ui';

import type { JobDetail } from '@/entities/job';

import { JobActions } from './JobActions';

interface Props {
  job: JobDetail;
}

// PC 오른쪽 카드: 지원자 수 · 마감까지 · 유형 칩 · 지원/저장 버튼 · 샘플 안내.
export async function JobActionCard({ job }: Props) {
  const [t, tJob, locale] = await Promise.all([
    getTranslations('jobDetail.side'),
    getTranslations('job'),
    getLocale(),
  ]);
  const timeLeft =
    job.daysLeft === null
      ? tJob('deadline.rolling')
      : job.daysLeft === 0
        ? tJob('deadline.todayShort')
        : `D-${new Intl.NumberFormat(locale).format(job.daysLeft)}`;

  return (
    <aside aria-label={t('label')} className="hidden flex-col gap-4 md:flex lg:sticky lg:top-24">
      <Card className="flex flex-col gap-4 p-6">
        <dl className="flex flex-col gap-3 text-sm">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-neutral-500">{t('applicants')}</dt>
            <dd className="font-semibold text-neutral-900 tabular-nums">
              {t('applicantsValue', { count: job.applicantCount })}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-neutral-500">{t('timeLeft')}</dt>
            <dd className="font-semibold text-neutral-900 tabular-nums">{timeLeft}</dd>
          </div>
        </dl>
        <ul className="flex flex-wrap gap-1.5">
          <li>
            <Tag>{tJob(`type.${job.jobType}`)}</Tag>
          </li>
          {job.sampleRequired && (
            <li>
              <Tag>{tJob('sampleRequiredLong')}</Tag>
            </li>
          )}
        </ul>
        <Suspense fallback={<div className="h-24" />}>
          <JobActions
            jobId={job.id}
            jobTitle={job.title}
            orgSlug={job.org.slug}
            jobStatus={job.status}
            variant="card"
          />
        </Suspense>
      </Card>
      {job.sampleRequired && <Notice>{t('sampleNotice')}</Notice>}
    </aside>
  );
}
