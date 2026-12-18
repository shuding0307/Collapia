'use client';

import { Search } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { BRAND_COUNTRY_OPTIONS, BRAND_SORTS, INDUSTRY_KEYS, type BrandSort } from '@/entities/org';
import { DIRECTORY_FILTERS_ENABLED } from '@/shared/config/features';
import { Checkbox, Input, Select } from '@/shared/ui';

import { useBrandFilters } from '../model/useBrandFilters';

// 17 검색·필터: 브랜드 이름, 정렬(진행 중 공고 많은 순 / 최근 공고순), 업종, 국가, 인증된 브랜드만, 진행 중 공고가 있는 브랜드만.
// 정렬에서 인증 브랜드를 위로 올리지 않는다 (policy/brand-verification).
export function BrandFilterBar() {
  const t = useTranslations('brandList');
  const tIndustry = useTranslations('onboarding.industries');
  const locale = useLocale();
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
  const { filters, apply } = useBrandFilters();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-3">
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
            placeholder={t('search.placeholder')}
            aria-label={t('search.label')}
            className="pl-9"
          />
        </form>
        <Select
          aria-label={t('sort.label')}
          value={filters.sort}
          className="w-44 md:w-52"
          onChange={(event) => apply({ ...filters, sort: event.target.value as BrandSort })}
        >
          {BRAND_SORTS.map((sort) => (
            <option key={sort} value={sort}>
              {t(`sort.${sort}`)}
            </option>
          ))}
        </Select>
      </div>
      {DIRECTORY_FILTERS_ENABLED && (
        <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:gap-4">
          <Select
            aria-label={t('filter.industry')}
            value={filters.industry ?? ''}
            className="md:w-44"
            onChange={(event) => apply({ ...filters, industry: event.target.value || null })}
          >
            <option value="">{t('filter.allIndustries')}</option>
            {INDUSTRY_KEYS.map((key) => (
              <option key={key} value={key}>
                {tIndustry(key)}
              </option>
            ))}
          </Select>
          <Select
            aria-label={t('filter.country')}
            value={filters.country ?? ''}
            className="md:w-44"
            onChange={(event) => apply({ ...filters, country: event.target.value || null })}
          >
            <option value="">{t('filter.allCountries')}</option>
            {BRAND_COUNTRY_OPTIONS.map((code) => (
              <option key={code} value={code}>
                {regionNames.of(code)}
              </option>
            ))}
          </Select>
          <Checkbox
            label={t('filter.verifiedOnly')}
            checked={filters.verifiedOnly}
            onChange={() => apply({ ...filters, verifiedOnly: !filters.verifiedOnly })}
          />
          <Checkbox
            label={t('filter.hasJobsOnly')}
            checked={filters.hasJobsOnly}
            onChange={() => apply({ ...filters, hasJobsOnly: !filters.hasJobsOnly })}
          />
        </div>
      )}
    </div>
  );
}
