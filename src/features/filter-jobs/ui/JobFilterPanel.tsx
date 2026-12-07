'use client';

import { useTranslations } from 'next-intl';

import { DEFAULT_JOB_FILTERS } from '@/entities/job';
import { Card } from '@/shared/ui';

import { useJobFilters } from '../model/useJobFilters';

import { JobFilterFields } from './JobFilterFields';

// PC 왼쪽 필터 패널 (08). 고르는 즉시 목록에 적용된다.
export function JobFilterPanel() {
  const t = useTranslations('jobList.filter');
  const { filters, apply } = useJobFilters();

  return (
    <Card as="aside" aria-label={t('title')} className="flex flex-col gap-6 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-neutral-900">{t('title')}</h2>
        <button
          type="button"
          onClick={() => apply({ ...DEFAULT_JOB_FILTERS, q: filters.q, sort: filters.sort })}
          className="rounded-md px-1 text-sm text-neutral-600 underline underline-offset-2 hover:text-neutral-900"
        >
          {t('reset')}
        </button>
      </div>
      <JobFilterFields value={filters} onChange={apply} idPrefix="panel" />
    </Card>
  );
}
