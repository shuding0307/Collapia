import { getLocale, getTranslations } from 'next-intl/server';

import type { JobSummary } from '@/entities/job';
import { formatMoney } from '@/shared/lib';
import { Card } from '@/shared/ui';

interface Props {
  job: JobSummary;
}

// 공고 조건을 어떻게 보여주는지 알려 주는 예시 카드. 누를 수 없고, 값은 목업 공고에서 가져온다.
export async function ExampleJobCard({ job }: Props) {
  const [t, tJob, locale] = await Promise.all([
    getTranslations('landing.creator.check.example'),
    getTranslations('job'),
    getLocale(),
  ]);
  const platforms = [...job.platforms.map((p) => tJob(`platform.${p}`)), ...job.otherPlatforms];
  const deadline =
    job.daysLeft === null
      ? tJob('deadline.rolling')
      : job.daysLeft === 0
        ? tJob('deadline.today')
        : tJob('deadline.daysLeft', { days: job.daysLeft });

  const highlights = [
    {
      label: t('pay'),
      value: formatMoney(job.payAmount, job.currency, locale),
      note: t(job.payType === 'per_video' ? 'payPerVideo' : 'payFixed'),
    },
    { label: t('headcount'), value: t('headcountValue', { count: job.headcount }) },
  ];
  const rows: [string, string][] = [
    [t('type'), tJob(`type.${job.jobType}`)],
    [t('platform'), platforms.join(', ')],
    [t('length'), tJob('videoLength', { seconds: job.videoLengthSec })],
    [t('face'), tJob(`face.${job.faceRequirement ?? 'any'}`)],
    [t('provided'), t(job.productShipping ? 'providedProduct' : 'providedNone')],
    [t('deadline'), deadline],
  ];

  return (
    <Card as="article" className="flex min-w-0 flex-col gap-4 p-5">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-success/10 px-2.5 py-0.5 text-success">
          <span aria-hidden className="size-1.5 rounded-full bg-success" />
          {t('open')}
        </span>
        <span className="text-neutral-500">{t('label')}</span>
      </div>
      <div className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-1">
          <h3 className="text-lg leading-snug font-semibold text-neutral-900">{job.title}</h3>
          <p className="text-sm text-neutral-500">{job.org.name}</p>
        </div>
        <dl className="flex gap-8 border-t border-neutral-100 pt-3.5">
          {highlights.map(({ label, value, note }) => (
            <div key={label} className="flex flex-col gap-0.5">
              <dt className="text-sm text-neutral-500">{label}</dt>
              <dd className="text-xl font-semibold text-accent tabular-nums md:text-2xl">
                {value}
                {note && <span className="block text-xs font-normal text-neutral-500">{note}</span>}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <dl
        aria-label={t('conditions')}
        className="grid border-t border-neutral-200 text-[13px] sm:grid-cols-2"
      >
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[96px_1fr] border-b border-neutral-200">
            <dt className="bg-neutral-50 px-2.5 py-2 text-neutral-600">{label}</dt>
            <dd className="px-2.5 py-2 text-neutral-900 tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
