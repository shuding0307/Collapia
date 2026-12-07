'use client';

import { useTranslations } from 'next-intl';

import { DEFAULT_CREATOR_FILTERS } from '@/entities/creator';
import { Card } from '@/shared/ui';

import { useCreatorFilters } from '../model/useCreatorFilters';

import { CreatorFilterFields } from './CreatorFilterFields';

// PC 왼쪽 필터 패널 (06). 고르는 즉시 목록에 적용된다.
export function CreatorFilterPanel() {
  const t = useTranslations('creatorSearch.filter');
  const { filters, apply } = useCreatorFilters();

  return (
    <Card as="aside" aria-label={t('title')} className="flex flex-col gap-6 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-neutral-900">{t('title')}</h2>
        <button
          type="button"
          onClick={() => apply({ ...DEFAULT_CREATOR_FILTERS, q: filters.q })}
          className="rounded-md px-1 text-sm text-neutral-600 underline underline-offset-2 hover:text-neutral-900"
        >
          {t('reset')}
        </button>
      </div>
      <CreatorFilterFields value={filters} onChange={apply} idPrefix="panel" />
    </Card>
  );
}
