import { getTranslations, setRequestLocale } from 'next-intl/server';

import {
  CreatorFilterPanel,
  CreatorSearchInput,
  MobileCreatorFilters,
} from '@/features/filter-creators';
import {
  CREATORS_PER_PAGE,
  CreatorSearchCardItem,
  parseCreatorFilters,
  serializeCreatorFilters,
} from '@/entities/creator';
import { searchCreatorsFor } from '@/entities/creator/server';
import { getOrganizationBySlug } from '@/entities/org/server';
import { getViewer } from '@/entities/viewer';
import { DIRECTORY_FILTERS_ENABLED } from '@/shared/config/features';
import { Link, redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { buttonStyles, Card, EmptyState, PageContainer, Pagination } from '@/shared/ui';

type SearchParams = Record<string, string | string[] | undefined>;

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParams>;
}

function toUrlSearchParams(raw: SearchParams) {
  const params = new URLSearchParams();
  Object.entries(raw).forEach(([key, value]) => {
    [value ?? []].flat().forEach((item) => params.append(key, item));
  });
  return params;
}

// 06 크리에이터 찾기. 인증된 회사·매니저만 볼 수 있고, 미인증이면 인증 안내만 보여준다.
// params · searchParams · 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function CreatorSearchPage({ params, searchParams }: Props) {
  const [{ locale }, raw] = await Promise.all([params, searchParams]);
  setRequestLocale(locale as Locale);
  const typedLocale = locale as Locale;

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/creators'), locale: typedLocale });
  if (viewer?.role !== 'company' && viewer?.role !== 'manager') {
    redirect({ href: '/', locale: typedLocale });
  }
  if (!viewer) return null;

  const [t, tCommon, orgs] = await Promise.all([
    getTranslations('creatorSearch'),
    getTranslations('common'),
    Promise.all(viewer.orgs.map((item) => getOrganizationBySlug(item.slug))),
  ]);
  // 연결된 브랜드 중 하나라도 인증돼 있으면 쓸 수 있다.
  const isVerified = orgs.some((org) => org?.verification.isVerified);

  if (!isVerified) {
    return (
      <PageContainer size="medium" className="flex flex-col gap-6">
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
        <Card className="flex flex-col items-start gap-4">
          <h2 className="text-lg font-semibold text-neutral-900">{t('gate.title')}</h2>
          <p className="text-sm leading-relaxed text-neutral-600">{t('gate.body')}</p>
          <Link href="/me/verify" className={buttonStyles({ variant: 'primary' })}>
            {t('gate.apply')}
          </Link>
        </Card>
      </PageContainer>
    );
  }

  const filters = parseCreatorFilters(toUrlSearchParams(raw));
  const { items, total, page, totalPages, limited } = await searchCreatorsFor(viewer.id, filters);

  function getPageHref(target: number) {
    const query = serializeCreatorFilters({ ...filters, page: target }).toString();
    return query ? `/creators?${query}` : '/creators';
  }

  return (
    <PageContainer className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
        <p className="text-sm text-neutral-600">{t('intro')}</p>
      </div>

      <div className="flex flex-col gap-4 md:gap-6">
        <CreatorSearchInput />
        {DIRECTORY_FILTERS_ENABLED && <MobileCreatorFilters />}

        <div
          className={
            DIRECTORY_FILTERS_ENABLED
              ? 'grid items-start gap-6 md:grid-cols-[18rem_minmax(0,1fr)]'
              : 'grid items-start gap-6'
          }
        >
          {DIRECTORY_FILTERS_ENABLED && (
            <div className="hidden md:block">
              <CreatorFilterPanel />
            </div>
          )}

          <section aria-label={t('results')} className="flex flex-col gap-4">
            {!limited && (
              <p className="text-sm text-neutral-600 tabular-nums">
                {t('count', { count: total })} · {t('countHint')}
              </p>
            )}

            {limited ? (
              <EmptyState title={t('limit.title')} description={t('limit.description')} />
            ) : items.length > 0 ? (
              <ul className="grid gap-3 md:grid-cols-2">
                {items.map((creator) => (
                  <li key={creator.id}>
                    <CreatorSearchCardItem creator={creator} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title={t('empty.title')}
                description={t('empty.description')}
                action={
                  <Link href="/creators" className={buttonStyles({ size: 'sm' })}>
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
            <p className="text-center text-sm text-neutral-500">
              {t('perPage', { count: CREATORS_PER_PAGE })}
            </p>
          </section>
        </div>
      </div>
    </PageContainer>
  );
}
