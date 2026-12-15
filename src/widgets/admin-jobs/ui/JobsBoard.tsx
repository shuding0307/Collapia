'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';

import {
  ADMIN_JOB_SORTS,
  ADMIN_JOB_TABS,
  ADMIN_JOB_TYPES,
  matchesAdminJobTab,
  needsReview,
  parseAdminJobTab,
  type AdminJob,
  type AdminJobSort,
  type AdminJobTab,
  type AdminJobType,
} from '@/entities/admin';
import type { JobReviewResult } from '@/features/review-job';
import { usePathname, useRouter } from '@/shared/i18n';
import { cn, formatMoney, useMediaQuery } from '@/shared/lib';
import {
  Badge,
  ButtonTabs,
  EmptyState,
  Input,
  ListDetail,
  Select,
  type BadgeTone,
} from '@/shared/ui';

import { JobDetail } from './JobDetail';

interface Props {
  initialJobs: AdminJob[];
}

const GRID = 'md:grid md:grid-cols-[1.8fr_1.1fr_1fr_0.5fr_0.7fr_0.9fr] md:items-center md:gap-4';

const SORTERS: Record<AdminJobSort, (a: AdminJob, b: AdminJob) => number> = {
  recent: (a, b) => b.createdOn.localeCompare(a.createdOn),
  deadline: (a, b) => (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999'),
  applicants: (a, b) => b.applicantCount - a.applicantCount,
};

// A3 공고 관리: 상태 탭, 검색·유형·정렬, 공고 목록, 처리 패널. 검토 필요 탭에는 자동 감지에 걸렸거나 신고된 공고가 모인다.
export function JobsBoard({ initialJobs }: Props) {
  const t = useTranslations('adminJobs');
  const tType = useTranslations('job.type');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const tab = parseAdminJobTab(searchParams?.get('tab'));
  const [jobs, setJobs] = useState(initialJobs);
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [type, setType] = useState<AdminJobType | ''>('');
  const [sort, setSort] = useState<AdminJobSort>('recent');

  const counts = Object.fromEntries(
    ADMIN_JOB_TABS.map((value) => [
      value,
      jobs.filter((job) => matchesAdminJobTab(job, value)).length,
    ]),
  ) as Record<AdminJobTab, number>;

  const visible = useMemo(() => {
    const text = query.trim().toLowerCase();
    return jobs
      .filter((job) => matchesAdminJobTab(job, tab))
      .filter((job) => (type ? job.jobType === type : true))
      .filter((job) =>
        text
          ? [job.title, job.brandName, job.registrant.name].some((field) =>
              field.toLowerCase().includes(text),
            )
          : true,
      )
      .sort(SORTERS[sort]);
  }, [jobs, tab, type, query, sort]);

  const selected =
    visible.find((job) => job.id === openId) ?? (isDesktop ? (visible[0] ?? null) : null);

  const dateFormat = new Intl.DateTimeFormat(locale, {
    month: '2-digit',
    day: '2-digit',
    timeZone: 'UTC',
  });

  function selectTab(next: AdminJobTab) {
    router.replace(next === 'open' ? pathname : `${pathname}?tab=${next}`, { scroll: false });
    setOpenId(null);
  }

  function applyResult(id: string, result: JobReviewResult) {
    setJobs((current) =>
      result.status === 'deleted'
        ? current.filter((job) => job.id !== id)
        : current.map((job) =>
            job.id === id
              ? {
                  ...job,
                  status: result.status as AdminJob['status'],
                  reviewFlags: result.hasFlags ? job.reviewFlags : [],
                  isEditRequested: result.isEditRequested,
                  message: result.message ?? (result.status === job.status ? job.message : null),
                  decidedOn: result.decidedOn,
                }
              : job,
          ),
    );
    if (result.status === 'deleted') setOpenId(null);
  }

  function statusBadge(job: AdminJob): { label: string; tone: BadgeTone } {
    if (needsReview(job)) return { label: t('statuses.review'), tone: 'warning' };
    const tone: Record<AdminJob['status'], BadgeTone> = {
      open: 'success',
      draft: 'neutral',
      closed: 'neutral',
      hidden: 'danger',
    };
    return { label: t(`statuses.${job.status}`), tone: tone[job.status] };
  }

  function payText(job: AdminJob) {
    const amount = formatMoney(job.payAmount, job.currency, locale);
    return t(`pay.${job.payType}`, { amount });
  }

  const detail = selected && (
    <JobDetail
      key={`${selected.id}-${selected.status}-${selected.reviewFlags.length}-${selected.isEditRequested}`}
      job={selected}
      payText={payText(selected)}
      onReviewed={(result) => applyResult(selected.id, result)}
      onTranslationSaved={(lang, version) =>
        setJobs((current) =>
          current.map((job) =>
            job.id === selected.id
              ? { ...job, versions: { ...job.versions, [lang]: version } }
              : job,
          ),
        )
      }
    />
  );

  return (
    <div className="flex flex-col gap-5">
      <ButtonTabs
        label={t('tabsLabel')}
        value={tab}
        onChange={selectTab}
        items={ADMIN_JOB_TABS.map((value) => ({
          value,
          label: t(`tabs.${value}`),
          count: counts[value],
        }))}
      />
      <div className="grid gap-3 md:grid-cols-[1fr_11rem_11rem]">
        <Input
          type="search"
          value={query}
          placeholder={t('search.placeholder')}
          aria-label={t('search.label')}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Select
          aria-label={t('type.label')}
          value={type}
          onChange={(event) => setType(event.target.value as AdminJobType | '')}
        >
          <option value="">{t('type.all')}</option>
          {ADMIN_JOB_TYPES.map((value) => (
            <option key={value} value={value}>
              {tType(value)}
            </option>
          ))}
        </Select>
        <Select
          aria-label={t('sort.label')}
          value={sort}
          onChange={(event) => setSort(event.target.value as AdminJobSort)}
        >
          {ADMIN_JOB_SORTS.map((value) => (
            <option key={value} value={value}>
              {t(`sort.${value}`)}
            </option>
          ))}
        </Select>
      </div>
      <ListDetail
        isDesktop={isDesktop}
        detail={detail ?? null}
        onClose={() => setOpenId(null)}
        asideLabel={t('detail.label')}
        panelTitle={selected?.title ?? ''}
        closeLabel={t('detail.close')}
        list={
          <section
            aria-label={t('listLabel')}
            className="rounded-card border border-neutral-200 bg-neutral-0"
          >
            {visible.length === 0 ? (
              <EmptyState title={t('empty')} />
            ) : (
              <>
                <div
                  aria-hidden
                  className={cn(
                    'hidden border-b border-neutral-200 px-5 py-3 text-xs text-neutral-500',
                    GRID,
                  )}
                >
                  <span>{t('columns.job')}</span>
                  <span>{t('columns.brand')}</span>
                  <span>{t('columns.pay')}</span>
                  <span>{t('columns.applicants')}</span>
                  <span>{t('columns.deadline')}</span>
                  <span>{t('columns.status')}</span>
                </div>
                <ul>
                  {visible.map((job) => {
                    const badge = statusBadge(job);
                    return (
                      <li key={job.id} className="border-b border-neutral-200 last:border-b-0">
                        <button
                          type="button"
                          aria-current={selected?.id === job.id ? 'true' : undefined}
                          onClick={() => setOpenId(job.id)}
                          className={cn(
                            'flex w-full flex-col gap-1.5 px-5 py-4 text-left text-sm transition-colors hover:bg-neutral-50 aria-[current=true]:bg-neutral-100',
                            GRID,
                          )}
                        >
                          <span className="flex flex-col">
                            <span className="font-medium text-neutral-900">{job.title}</span>
                            <span className="text-neutral-500">
                              {t('createdLine', {
                                type: tType(job.jobType),
                                date: dateFormat.format(new Date(job.createdOn)),
                              })}
                            </span>
                          </span>
                          <span className="flex flex-col">
                            <span className="text-neutral-900">{job.brandName}</span>
                            <span className="text-neutral-500">{job.registrant.name}</span>
                          </span>
                          <span className="text-neutral-900">{payText(job)}</span>
                          <span className="text-neutral-900 tabular-nums">
                            {job.applicantCount}
                          </span>
                          <span className="text-neutral-600 tabular-nums">
                            {job.deadline
                              ? dateFormat.format(new Date(job.deadline))
                              : t('noDeadline')}
                          </span>
                          <span>
                            <Badge tone={badge.tone}>{badge.label}</Badge>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </section>
        }
      />
    </div>
  );
}
