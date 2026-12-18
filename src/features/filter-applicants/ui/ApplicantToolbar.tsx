'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import {
  APPLICANT_STATUSES,
  APPLICANT_VIEWS,
  type ApplicantStatus,
  type ApplicantView,
} from '@/entities/applicant';
import { cn } from '@/shared/lib';
import { buttonStyles } from '@/shared/ui';

import { useApplicantFilters } from '../model/useApplicantFilters';

interface Props {
  /** 상태 칩에 보여줄 개수 */
  counts: Record<ApplicantStatus | 'all', number>;
  /** 보기 전환 왼쪽, 같은 줄에 놓을 요약 글 */
  children?: ReactNode;
}

// 보기(보드·목록) 전환과 모바일 상태 칩. 이 공고의 지원자만 보여서 공고 선택·조건 필터는 두지 않는다 (2026-12-19).
export function ApplicantToolbar({ counts, children }: Props) {
  const t = useTranslations('applicants.toolbar');
  const tStatus = useTranslations('application.status');
  const { filters, apply } = useApplicantFilters();
  const view = filters.view;

  return (
    <div className="flex flex-col gap-3">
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
      <div className="flex items-center justify-between gap-3">
        {children}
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
    </div>
  );
}
