import { useLocale, useTranslations } from 'next-intl';

import type { StudioJobRow } from '@/entities/job';
import { Link } from '@/shared/i18n';
import { Badge, buttonStyles, Card } from '@/shared/ui';

interface Props {
  job: StudioJobRow;
}

// 공고 한 줄: 제목·브랜드(담당 매니저)·상태, 지원자 수·선정 현황·마감, 지원자 관리 버튼 (임시저장은 이어서 작성).
export function StudioJobRowCard({ job }: Props) {
  const t = useTranslations('studioJobs.row');
  const locale = useLocale();
  const isOpen = job.status === 'open';
  const deadline = job.deadline
    ? t('deadline', {
        date: new Intl.DateTimeFormat(locale, {
          month: 'numeric',
          day: 'numeric',
          timeZone: 'UTC',
        }).format(new Date(`${job.deadline.slice(0, 10)}T00:00:00Z`)),
      })
    : t('rolling');

  return (
    <Card className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={isOpen ? 'accent' : 'neutral'}>{t(`status.${job.status}`)}</Badge>
          <span className="text-sm text-neutral-600">
            {job.managerName
              ? t('orgWithManager', { org: job.orgName, name: job.managerName })
              : job.orgName}
          </span>
        </div>
        <h2 className="text-base font-semibold text-neutral-900">{job.title}</h2>
        {isOpen && (
          <p className="text-sm text-neutral-600 tabular-nums">
            {t('applicants', { count: job.applicantCount })} ·{' '}
            {t('selected', { selected: job.selectedCount, headcount: job.headcount })} · {deadline}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {isOpen ? (
          <>
            <Link href={`/jobs/${job.id}`} className={buttonStyles()}>
              {t('view')}
            </Link>
            <Link
              href={`/studio/jobs/${job.id}/applicants`}
              className={buttonStyles({ variant: 'primary' })}
            >
              {t('manage')}
            </Link>
          </>
        ) : (
          <Link href="/studio/jobs/new" className={buttonStyles()}>
            {t('continue')}
          </Link>
        )}
      </div>
    </Card>
  );
}
