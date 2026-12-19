import { getTranslations } from 'next-intl/server';

import {
  JobFilterPanel,
  JobSearchInput,
  JobSortSelect,
  MobileJobFilters,
} from '@/features/filter-jobs';
import { JobCard, parseJobFilters, serializeJobFilters } from '@/entities/job';
import { searchJobs } from '@/entities/job/server';
import { JOB_FILTERS_ENABLED } from '@/shared/config/features';
import { Link } from '@/shared/i18n';
import { buttonStyles, EmptyState, Pagination } from '@/shared/ui';

export type JobListSearchParams = Record<string, string | string[] | undefined>;

interface Props {
  searchParams: Promise<JobListSearchParams>;
}

function toUrlSearchParams(raw: JobListSearchParams) {
  const params = new URLSearchParams();
  Object.entries(raw).forEach(([key, value]) => {
    [value ?? []].flat().forEach((item) => params.append(key, item));
  });
  return params;
}

export async function JobListResults({ searchParams }: Props) {
  const [t, tCommon, raw] = await Promise.all([
    getTranslations('jobList'),
    getTranslations('common'),
    searchParams,
  ]);
  const filters = parseJobFilters(toUrlSearchParams(raw));
  const { items, total, page, totalPages } = await searchJobs(filters);

  function getPageHref(target: number) {
    const query = serializeJobFilters({ ...filters, page: target }).toString();
    return query ? `/jobs?${query}` : '/jobs';
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="flex gap-3">
        <JobSearchInput />
        <JobSortSelect className="hidden w-44 md:block" />
      </div>
      {JOB_FILTERS_ENABLED && <MobileJobFilters />}

      <div
        className={
          JOB_FILTERS_ENABLED
            ? 'grid items-start gap-6 md:grid-cols-[18rem_minmax(0,1fr)]'
            : 'grid items-start gap-6'
        }
      >
        {JOB_FILTERS_ENABLED && (
          <div className="hidden md:block">
            <JobFilterPanel />
          </div>
        )}

        <section aria-label={t('results')} className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-neutral-600 tabular-nums">{t('count', { count: total })}</p>
            <JobSortSelect className="w-36 md:hidden" />
          </div>

          {items.length > 0 ? (
            <ul className="flex flex-col gap-3">
              {items.map((job) => (
                <li key={job.id}>
                  <JobCard job={job} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title={t('empty.title')}
              description={t('empty.description')}
              action={
                <Link href="/jobs" className={buttonStyles({ size: 'sm' })}>
                  {t('empty.reset')}
                </Link>
              }
            />
          )}

          <Pagination
            currentPage={page}
            totalPages={totalPages}
            getHref={getPageHref}
            label={tCommon('pagination')}
            previousLabel={tCommon('previous')}
            nextLabel={tCommon('next')}
          />
        </section>
      </div>
    </div>
  );
}
