import { getTranslations } from 'next-intl/server';

import { Link } from '@/shared/i18n';
import { Badge, Card } from '@/shared/ui';

import type { ManagerJob } from '@/entities/manager';

import { viewerOwnsManager } from './viewerIsManager';

interface Props {
  managerId: string;
  managerName: string;
  jobs: ManagerJob[];
}

// 내 공고(임시저장·게시 중). 본인에게만 보인다. 임시저장은 수정 화면으로, 게시 중은 공고 상세로 간다.
export async function ManagerJobsSection({ managerId, managerName, jobs }: Props) {
  if (!(await viewerOwnsManager(managerId))) return null;
  const [t, tJob] = await Promise.all([
    getTranslations('managerPage.jobs'),
    getTranslations('job'),
  ]);

  return (
    <Card
      as="section"
      aria-labelledby="manager-jobs-title"
      className="flex flex-col gap-2 p-5 md:p-6"
    >
      <h2 id="manager-jobs-title" className="text-lg font-semibold text-neutral-900">
        {t('title')}
      </h2>
      {jobs.length === 0 ? (
        <p className="py-2 text-sm text-neutral-500">{t('empty')}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-neutral-200">
          {jobs.map((job) => (
            <li
              key={job.id}
              className="relative flex items-start justify-between gap-4 py-4 first:pt-2"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <Link
                  href={
                    job.status === 'draft' ? `/studio/jobs/new?draft=${job.id}` : `/jobs/${job.id}`
                  }
                  className="font-semibold text-neutral-900 after:absolute after:inset-0 hover:underline"
                >
                  {job.title}
                </Link>
                <p className="text-sm text-neutral-600">
                  {job.orgName} · {tJob('manager', { name: managerName })}
                </p>
              </div>
              <Badge className={job.status === 'draft' ? 'shrink-0 border-dashed' : 'shrink-0'}>
                {t(`status.${job.status}`)}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
