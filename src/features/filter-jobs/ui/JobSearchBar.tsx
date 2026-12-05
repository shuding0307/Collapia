'use client';

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { JOB_SORTS, type JobSort } from '@/entities/job';
import { cn } from '@/shared/lib';
import { Input, Select } from '@/shared/ui';

import { useJobFilters } from '../model/useJobFilters';

// 키워드 검색. Enter(모바일은 키보드의 검색 키)로 적용한다.
export function JobSearchInput() {
  const t = useTranslations('jobList.search');
  const { filters, apply } = useJobFilters();

  return (
    <form
      role="search"
      className="relative flex-1"
      onSubmit={(event) => {
        event.preventDefault();
        const q = new FormData(event.currentTarget).get('q');
        apply({ ...filters, q: typeof q === 'string' ? q.trim() : '' });
      }}
    >
      <Search
        aria-hidden
        size={16}
        strokeWidth={1.5}
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400"
      />
      <Input
        key={filters.q}
        name="q"
        type="search"
        enterKeyHint="search"
        defaultValue={filters.q}
        maxLength={100}
        placeholder={t('placeholder')}
        aria-label={t('label')}
        className="pl-9"
      />
    </form>
  );
}

interface SortProps {
  className?: string;
}

// 최신순 / 단가 높은순 / 마감 임박순
export function JobSortSelect({ className }: SortProps) {
  const t = useTranslations('jobList.sort');
  const { filters, apply } = useJobFilters();

  return (
    <Select
      aria-label={t('label')}
      value={filters.sort}
      onChange={(event) => apply({ ...filters, sort: event.target.value as JobSort })}
      className={cn(className)}
    >
      {JOB_SORTS.map((sort) => (
        <option key={sort} value={sort}>
          {t(sort)}
        </option>
      ))}
    </Select>
  );
}
