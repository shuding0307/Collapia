import { useLocale, useTranslations } from 'next-intl';

import { Link } from '@/shared/i18n';
import { formatMoney } from '@/shared/lib';
import { Badge } from '@/shared/ui';

import type { JobSummary } from '../model/types';

interface Props {
  job: JobSummary;
}

// 브랜드 페이지의 "진행 중인 공고" 한 줄: 제목, 조건 요약, 담당 매니저, 지원자 수. 브랜드는 이미 알고 있어서 이름은 빼고 보여준다.
export function JobListRow({ job }: Props) {
  const t = useTranslations('job');
  const locale = useLocale();
  const deadline =
    job.daysLeft === null
      ? t('deadline.rolling')
      : job.daysLeft === 0
        ? t('deadline.today')
        : t('deadline.daysLeft', { days: job.daysLeft });
  const summary = [
    `${t(`payType.${job.payType}`)} ${formatMoney(job.payAmount, job.currency, locale)}`,
    ...job.platforms.map((platform) => t(`platform.${platform}`)),
    ...(job.faceRequirement ? [t(`face.${job.faceRequirement}`)] : []),
    deadline,
  ];

  return (
    <div className="relative flex items-start justify-between gap-4 py-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="font-semibold text-neutral-900">
          <Link href={`/jobs/${job.id}`} className="after:absolute after:inset-0 hover:underline">
            {job.title}
          </Link>
        </h3>
        <p className="text-sm text-neutral-600">{summary.join(' · ')}</p>
        {job.managerName && (
          <p className="text-sm text-neutral-500">{t('manager', { name: job.managerName })}</p>
        )}
      </div>
      <Badge className="shrink-0 tabular-nums">
        {t('applicants', { count: job.applicantCount })}
      </Badge>
    </div>
  );
}
