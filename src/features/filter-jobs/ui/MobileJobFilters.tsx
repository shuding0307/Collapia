'use client';

import { X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import {
  countActiveFilters,
  DEFAULT_JOB_FILTERS,
  serializeJobFilters,
  type JobFilters,
} from '@/entities/job';
import { cn } from '@/shared/lib';
import { BottomSheet, buttonStyles } from '@/shared/ui';

import { countJobs } from '../api/countJobs.action';
import { useJobFilters } from '../model/useJobFilters';

import { JobFilterFields } from './JobFilterFields';

interface ActiveChip {
  key: string;
  label: string;
  next: JobFilters;
}

function toggleOut<T>(list: T[], item: T) {
  return list.filter((value) => value !== item);
}

// 적용된 필터를 칩 하나씩으로 풀어 낸다. 칩을 누르면 그 필터만 빠진다.
function useActiveChips(filters: JobFilters): ActiveChip[] {
  const t = useTranslations('jobList.filter');
  const tJob = useTranslations('job');
  const locale = useLocale();
  const languageNames = new Intl.DisplayNames(locale, { type: 'language' });
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
  const chips: ActiveChip[] = [];

  filters.types.forEach((type) =>
    chips.push({
      key: `type-${type}`,
      label: tJob(`type.${type}`),
      next: { ...filters, types: toggleOut(filters.types, type) },
    }),
  );
  filters.platforms.forEach((platform) =>
    chips.push({
      key: `platform-${platform}`,
      label: tJob(`platform.${platform}`),
      next: { ...filters, platforms: toggleOut(filters.platforms, platform) },
    }),
  );
  if (filters.face) {
    chips.push({
      key: 'face',
      label: tJob(`face.${filters.face}`),
      next: { ...filters, face: null },
    });
  }
  if (filters.language) {
    chips.push({
      key: 'language',
      label: languageNames.of(filters.language) ?? filters.language,
      next: { ...filters, language: null },
    });
  }
  if (filters.country) {
    chips.push({
      key: 'country',
      label: regionNames.of(filters.country) ?? filters.country,
      next: { ...filters, country: null },
    });
  }
  if (filters.payType) {
    chips.push({
      key: 'payType',
      label: tJob(`payType.${filters.payType}`),
      next: { ...filters, payType: null },
    });
  }
  if (filters.minPay !== null || filters.maxPay !== null) {
    chips.push({
      key: 'payRange',
      label:
        filters.minPay !== null && filters.maxPay !== null
          ? t('payRangeBoth', { min: filters.minPay, max: filters.maxPay })
          : filters.minPay !== null
            ? t('payRangeMin', { min: filters.minPay })
            : t('payRangeMax', { max: filters.maxPay ?? 0 }),
      next: { ...filters, minPay: null, maxPay: null },
    });
  }
  const flags = [
    ['hasShipping', t('shipping')],
    ['sampleOptional', t('sampleOptional')],
    ['verifiedOnly', t('verifiedOnly')],
    ['rollingOnly', t('rollingOnly')],
  ] as const;
  flags.forEach(([key, label]) => {
    if (filters[key]) chips.push({ key, label, next: { ...filters, [key]: false } });
  });
  return chips;
}

// 모바일: 필터 버튼(적용 개수) + 적용된 필터 칩 + 아래에서 올라오는 필터 시트 (M1·M2).
export function MobileJobFilters() {
  const t = useTranslations('jobList.filter');
  const { filters, apply } = useJobFilters();
  const chips = useActiveChips(filters);
  const activeCount = countActiveFilters(filters);

  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<JobFilters>(filters);
  const [count, setCount] = useState<number | null>(null);
  const draftQuery = serializeJobFilters(draft).toString();

  // 시트에서 고르는 동안 "공고 n개 보기" 숫자를 바꿔 보여준다.
  useEffect(() => {
    if (!isOpen) return;
    let isStale = false;
    countJobs(draftQuery).then((total) => {
      if (!isStale) setCount(total);
    });
    return () => {
      isStale = true;
    };
  }, [isOpen, draftQuery]);

  function handleOpen() {
    setDraft(filters);
    setCount(null);
    setIsOpen(true);
  }

  function handleApply() {
    apply(draft);
    setIsOpen(false);
  }

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 md:hidden">
      <button
        type="button"
        onClick={handleOpen}
        className={cn(
          buttonStyles({ size: 'sm' }),
          activeCount > 0 && 'border-accent bg-accent-subtle text-accent hover:bg-accent-subtle',
        )}
      >
        {activeCount > 0 ? t('openWithCount', { count: activeCount }) : t('open')}
      </button>
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          aria-label={t('remove', { label: chip.label })}
          onClick={() => apply(chip.next)}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-control border border-neutral-200 bg-neutral-0 px-3 text-sm text-neutral-900 hover:border-neutral-300"
        >
          {chip.label}
          <X aria-hidden size={14} strokeWidth={1.5} className="text-neutral-500" />
        </button>
      ))}

      <BottomSheet
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={t('title')}
        closeLabel={t('close')}
        footer={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setDraft({ ...DEFAULT_JOB_FILTERS, q: draft.q, sort: draft.sort })}
              className={buttonStyles({ className: 'flex-1' })}
            >
              {t('reset')}
            </button>
            <button
              type="button"
              onClick={handleApply}
              className={buttonStyles({ variant: 'primary', className: 'flex-[2]' })}
            >
              {count === null ? t('viewResultsPlain') : t('viewResults', { count })}
            </button>
          </div>
        }
      >
        <JobFilterFields value={draft} onChange={setDraft} idPrefix="sheet" />
      </BottomSheet>
    </div>
  );
}
