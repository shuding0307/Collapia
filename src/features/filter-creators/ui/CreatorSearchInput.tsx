'use client';

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Input } from '@/shared/ui';

import { useCreatorFilters } from '../model/useCreatorFilters';

// 키워드 검색(이름·한 줄 소개). Enter(모바일은 키보드의 검색 키)로 적용한다.
export function CreatorSearchInput() {
  const t = useTranslations('creatorSearch.search');
  const { filters, apply } = useCreatorFilters();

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
