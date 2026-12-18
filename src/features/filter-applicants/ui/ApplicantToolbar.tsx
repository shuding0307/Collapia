'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import {
  APPLICANT_STATUSES,
  APPLICANT_VIEWS,
  countActiveApplicantFilters,
  type ApplicantFilters,
  type ApplicantStatus,
  type ApplicantView,
} from '@/entities/applicant';
import { cn } from '@/shared/lib';
import { BottomSheet, buttonStyles } from '@/shared/ui';

import { useApplicantFilters } from '../model/useApplicantFilters';

import { ApplicantFilterFields } from './ApplicantFilterFields';

interface Props {
  /** 상태 칩에 보여줄 개수 */
  counts: Record<ApplicantStatus | 'all', number>;
  /** 필터를 적용한 뒤의 지원자 수 (모바일 시트 버튼) */
  matchedCount: number;
}

// 보기(보드·목록) 전환, 필터, 모바일 상태 칩. 모바일은 필터를 시트로 연다 (M12).
export function ApplicantToolbar({ counts, matchedCount }: Props) {
  const t = useTranslations('applicants.toolbar');
  const tStatus = useTranslations('application.status');
  const { filters, apply } = useApplicantFilters();
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<ApplicantFilters>(filters);
  const activeCount = countActiveApplicantFilters(filters);
  const view = filters.view;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            setDraft(filters);
            setIsOpen(true);
          }}
          className={cn(
            buttonStyles({ size: 'sm' }),
            'md:hidden',
            activeCount > 0 && 'border-accent bg-accent-subtle text-accent hover:bg-accent-subtle',
          )}
        >
          {activeCount > 0 ? t('filterWithCount', { count: activeCount }) : t('filter')}
        </button>
        <div role="group" aria-label={t('view.label')} className="ml-auto flex gap-2">
          {APPLICANT_VIEWS.map((value: ApplicantView) => {
            // 보기를 고르지 않았으면 PC 는 보드, 모바일은 목록이 기본이다.
            const isActive = view === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={isActive}
                onClick={() => apply({ ...filters, view: isActive ? null : value })}
                className={cn(
                  buttonStyles({ size: 'sm', variant: isActive ? 'primary' : 'secondary' }),
                  'rounded-full',
                )}
              >
                {t(`view.${value}`)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="hidden md:block">
        <ApplicantFilterFields value={filters} onChange={apply} idPrefix="toolbar" />
      </div>

      <div
        role="group"
        aria-label={t('status.label')}
        className="flex gap-2 overflow-x-auto md:hidden"
      >
        {(['all', ...APPLICANT_STATUSES] as const).map((value) => {
          const isActive = (filters.status ?? 'all') === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={isActive}
              onClick={() => apply({ ...filters, status: value === 'all' ? null : value })}
              className={cn(
                buttonStyles({ size: 'sm', variant: isActive ? 'primary' : 'secondary' }),
                'shrink-0 rounded-full',
              )}
            >
              {value === 'all' ? t('status.all') : tStatus(value)}{' '}
              <span className="tabular-nums">{counts[value]}</span>
            </button>
          );
        })}
      </div>

      <BottomSheet
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={t('filterTitle')}
        closeLabel={t('close')}
        footer={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setDraft({ ...draft, face: null, language: null, sample: null })}
              className={buttonStyles({ className: 'flex-1' })}
            >
              {t('reset')}
            </button>
            <button
              type="button"
              onClick={() => {
                apply(draft);
                setIsOpen(false);
              }}
              className={buttonStyles({ variant: 'primary', className: 'flex-[2]' })}
            >
              {t('apply', { count: matchedCount })}
            </button>
          </div>
        }
      >
        <ApplicantFilterFields value={draft} onChange={setDraft} idPrefix="sheet" />
      </BottomSheet>
    </div>
  );
}
