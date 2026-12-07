import { getTranslations } from 'next-intl/server';

import { BrandFilterBar } from '@/features/filter-brands';
import {
  BrandCardItem,
  isUnfilteredBrandQuery,
  parseBrandFilters,
  serializeBrandFilters,
} from '@/entities/org';
import { searchBrandDirectory } from '@/entities/org/server';
import { Link } from '@/shared/i18n';
import { buttonStyles, EmptyState, Pagination } from '@/shared/ui';

export type BrandListSearchParams = Record<string, string | string[] | undefined>;

interface Props {
  searchParams: Promise<BrandListSearchParams>;
}

function toUrlSearchParams(raw: BrandListSearchParams) {
  const params = new URLSearchParams();
  Object.entries(raw).forEach(([key, value]) => {
    [value ?? []].flat().forEach((item) => params.append(key, item));
  });
  return params;
}

export async function BrandListResults({ searchParams }: Props) {
  const [t, tCommon, raw] = await Promise.all([
    getTranslations('brandList'),
    getTranslations('common'),
    searchParams,
  ]);
  const filters = parseBrandFilters(toUrlSearchParams(raw));
  const { items, total, page, totalPages } = await searchBrandDirectory(filters);

  function getPageHref(target: number) {
    const query = serializeBrandFilters({ ...filters, page: target }).toString();
    return query ? `/brands?${query}` : '/brands';
  }

  return (
    <div className="flex flex-col gap-5">
      {/* 필터 없는 첫 페이지만 검색엔진에 노출한다 (policy/crawling) */}
      {(!isUnfilteredBrandQuery(filters) || filters.page > 1) && (
        <meta name="robots" content="noindex" />
      )}
      <BrandFilterBar />
      <p className="text-sm text-neutral-600 tabular-nums">{t('count', { count: total })}</p>
      {items.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((brand) => (
            <li key={brand.slug}>
              <BrandCardItem brand={brand} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={t('empty.title')}
          description={t('empty.description')}
          action={
            <Link href="/brands" className={buttonStyles({ size: 'sm' })}>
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
    </div>
  );
}
