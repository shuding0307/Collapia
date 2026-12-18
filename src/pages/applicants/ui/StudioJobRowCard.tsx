import { useLocale, useTranslations } from 'next-intl';

import type { StudioJobRow } from '@/entities/job';
import { DeleteJobDraftButton } from '@/features/delete-job-draft';
import { isUuid } from '@/shared/lib';
import { Link } from '@/shared/i18n';
import { Badge, buttonStyles, Card, Notice } from '@/shared/ui';

interface Props {
  job: StudioJobRow;
}

// 공고 한 줄: 제목·브랜드(담당 매니저)·상태, 지원자 수·선정 현황·마감, 지원자 관리 · 공고 보기 (임시저장은 이어서 작성 · 삭제). 마감은 공고 상세에서만 한다 (2026-12-18).
export function StudioJobRowCard({ job }: Props) {
  const t = useTranslations('studioJobs.row');
  const locale = useLocale();
  const isOpen = job.status === 'open';
  const showsCounts = job.status !== 'draft';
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
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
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
          {showsCounts && (
            <p className="text-sm text-neutral-600 tabular-nums">
              {t('applicants', { count: job.applicantCount })} ·{' '}
              {t('selected', { selected: job.selectedCount, headcount: job.headcount })} ·{' '}
              {deadline}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {job.status === 'draft' ? (
            <>
              <DeleteJobDraftButton jobId={job.id} title={job.title} />
              <Link
                href={isUuid(job.id) ? `/studio/jobs/new?draft=${job.id}` : '/studio/jobs/new'}
                className={buttonStyles({ variant: 'primary' })}
              >
                {t('continue')}
              </Link>
            </>
          ) : (
            <>
              <Link
                href={`/studio/jobs/${job.id}/applicants`}
                className={buttonStyles({ variant: isOpen ? 'primary' : 'secondary' })}
              >
                {t('manageApplicants')}
              </Link>
              <Link href={`/jobs/${job.id}`} className={buttonStyles()}>
                {t('view')}
              </Link>
            </>
          )}
        </div>
      </div>
      {job.moderation && (
        <Notice tone="warning" title={t(`moderation.${job.moderation.kind}`)}>
          {job.moderation.message
            ? t('moderation.reason', { message: job.moderation.message })
            : t('moderation.noReason')}
          {job.moderation.kind === 'editRequested' && <> {t('moderation.guide')}</>}
        </Notice>
      )}
    </Card>
  );
}
