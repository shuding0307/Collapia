import { getTranslations, setRequestLocale } from 'next-intl/server';

import { parseStatsQuery, STATS_RANGES, statsEarliest } from '@/entities/admin';
import { adminStatsToday, getAdminStats } from '@/entities/admin/server';
import { getViewer, requireMfa } from '@/entities/viewer';
import { redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { LinkTabs, PageContainer, PageHeader } from '@/shared/ui';

import { ExportCsvButton } from './ExportCsvButton';
import { CustomRangeForm } from './RangeControls';
import {
  BreakdownCards,
  FunnelCard,
  KpiCards,
  OperationsCards,
  TopJobsCard,
  TrendCharts,
} from './Sections';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// A6 통계. 관리자만 볼 수 있다. 영상 조회수는 다루지 않고 개인을 알아볼 수 있는 정보는 보여주지 않는다.
// 쿠키·쿼리를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function AdminStatsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/admin/stats'), locale: locale as Locale });
  if (viewer?.role !== 'admin') redirect({ href: '/', locale: locale as Locale });
  await requireMfa(viewer, '/admin/stats', locale as Locale);

  const viewerId = viewer?.id ?? '';
  const today = adminStatsToday(viewerId);
  const query = parseStatsQuery(await searchParams, today);
  const [t, stats] = await Promise.all([
    getTranslations('adminStats'),
    getAdminStats(viewerId, query),
  ]);

  const hrefFor = (range: (typeof STATS_RANGES)[number]) =>
    range === 'custom'
      ? `/admin/stats?range=custom&from=${query.from}&to=${query.to}`
      : `/admin/stats?range=${range}`;

  return (
    <PageContainer className="flex flex-col gap-6">
      <PageHeader
        title={t('title')}
        description={t('period', {
          from: query.from.replaceAll('-', '.'),
          to: query.to.replaceAll('-', '.'),
        })}
        action={
          <ExportCsvButton
            label={t('export')}
            filename={`collapia-stats-${query.from}_${query.to}.csv`}
            header={[
              t('csv.date'),
              t('csv.creators'),
              t('csv.companies'),
              t('csv.managers'),
              t('csv.jobs'),
              t('csv.applications'),
              t('csv.selections'),
              t('csv.verifiedBrands'),
            ]}
            rows={stats.days.map((day) => [
              day.date,
              day.creators,
              day.companies,
              day.managers,
              day.jobs,
              day.applications,
              day.selections,
              day.verifiedBrands,
            ])}
          />
        }
      />
      <LinkTabs
        variant="pill"
        label={t('range.label')}
        activeHref={hrefFor(query.range)}
        items={STATS_RANGES.map((range) => ({ href: hrefFor(range), label: t(`range.${range}`) }))}
      />
      {query.range === 'custom' && (
        <CustomRangeForm query={query} earliest={statsEarliest(today)} latest={today} />
      )}

      <KpiCards stats={stats} />
      <FunnelCard stats={stats} />
      <TrendCharts stats={stats} />
      <BreakdownCards stats={stats} />
      <OperationsCards stats={stats} />
      <TopJobsCard stats={stats} />
      <p className="text-sm text-neutral-500">{t('note')}</p>
    </PageContainer>
  );
}
