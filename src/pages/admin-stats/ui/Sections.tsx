import { getLocale, getTranslations } from 'next-intl/server';

import type { AdminStats } from '@/entities/admin';
import { Link } from '@/shared/i18n';
import { BarList, Card, SectionHeading, TimeChart } from '@/shared/ui';

const dateLabel = (date: string) => date.slice(5).replace('-', '/');

function percent(value: number, locale: string, digits = 0) {
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: digits,
  }).format(value);
}

export async function KpiCards({ stats }: { stats: AdminStats }) {
  const [t, locale] = await Promise.all([getTranslations('adminStats.kpi'), getLocale()]);
  const nf = new Intl.NumberFormat(locale);
  const { totals, query } = stats;
  const items = [
    {
      key: 'members',
      value: nf.format(totals.members),
      note: t('membersNote', { count: nf.format(totals.membersGained) }),
    },
    {
      key: 'jobs',
      value: nf.format(totals.jobsPosted),
      note: t('jobsNote', { count: totals.rollingJobs }),
    },
    {
      key: 'applications',
      value: nf.format(totals.applications),
      note: t('applicationsNote', { average: totals.applicationsPerJob }),
    },
    {
      key: 'selectionRate',
      value: percent(totals.selectionRate, locale),
      note: t('selectionRateNote', {
        selected: nf.format(totals.selections),
        applied: nf.format(totals.applications),
      }),
    },
  ] as const;
  return (
    <section
      aria-label={t('label', { from: query.from, to: query.to })}
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {items.map((item) => (
        <Card key={item.key} className="flex flex-col gap-2 p-5">
          <p className="text-sm text-neutral-600">{t(item.key)}</p>
          <p className="text-3xl font-semibold text-neutral-900">{item.value}</p>
          <p className="text-sm text-neutral-500">{item.note}</p>
        </Card>
      ))}
    </section>
  );
}

export async function FunnelCard({ stats }: { stats: AdminStats }) {
  const [t, locale] = await Promise.all([getTranslations('adminStats.funnel'), getLocale()]);
  const { funnel } = stats;
  const steps = [
    { key: 'signups', count: funnel.signups },
    { key: 'profileCompleted', count: funnel.profileCompleted },
    { key: 'firstApplication', count: funnel.firstApplication },
    { key: 'firstSelection', count: funnel.firstSelection },
    { key: 'reselected', count: funnel.reselected },
  ] as const;
  return (
    <Card as="section" aria-labelledby="stats-funnel" className="flex flex-col gap-4">
      <SectionHeading title={<span id="stats-funnel">{t('title')}</span>} />
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {steps.map((step) => {
          const ratio = funnel.signups > 0 ? step.count / funnel.signups : 0;
          return (
            <li
              key={step.key}
              className="flex flex-col gap-2 rounded-card border border-neutral-200 p-4"
            >
              <p className="text-sm text-neutral-600">{t(step.key)}</p>
              <p className="text-2xl font-semibold text-neutral-900">{step.count}</p>
              <p className="text-sm text-neutral-500">{percent(ratio, locale)}</p>
              <span aria-hidden className="block h-1.5 w-full rounded-full bg-neutral-100">
                <span
                  className="block h-1.5 rounded-full bg-neutral-900"
                  style={{ width: `${Math.max(ratio * 100, 1)}%` }}
                />
              </span>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

export async function TrendCharts({ stats }: { stats: AdminStats }) {
  const [t, locale] = await Promise.all([getTranslations('adminStats.charts'), getLocale()]);
  const categories = stats.days.map((day) => ({ key: day.date, label: dateLabel(day.date) }));
  const table = { toggleLabel: t('table'), categoryHeader: t('date') };
  const small = [
    { key: 'jobs', color: 'var(--color-chart-1)', values: stats.days.map((d) => d.jobs) },
    {
      key: 'applications',
      color: 'var(--color-chart-2)',
      values: stats.days.map((d) => d.applications),
    },
    {
      key: 'selections',
      color: 'var(--color-chart-3)',
      values: stats.days.map((d) => d.selections),
    },
  ] as const;
  const { signupPaths } = stats;

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card as="section" aria-labelledby="stats-signups" className="flex flex-col gap-4">
          <SectionHeading title={<span id="stats-signups">{t('signups.title')}</span>} />
          <TimeChart
            kind="stackedColumn"
            summary={t('signups.summary')}
            categories={categories}
            table={table}
            series={[
              {
                key: 'creators',
                label: t('signups.creators'),
                color: 'var(--color-chart-1)',
                values: stats.days.map((d) => d.creators),
              },
              {
                key: 'companies',
                label: t('signups.companies'),
                color: 'var(--color-chart-2)',
                values: stats.days.map((d) => d.companies),
              },
              {
                key: 'managers',
                label: t('signups.managers'),
                color: 'var(--color-chart-3)',
                values: stats.days.map((d) => d.managers),
              },
            ]}
          />
          <p className="text-sm text-neutral-600">
            {t('signups.paths', {
              kakao: percent(signupPaths.kakao, locale),
              email: percent(signupPaths.email, locale),
            })}
          </p>
        </Card>
        <Card as="section" aria-labelledby="stats-verified" className="flex flex-col gap-4">
          <SectionHeading title={<span id="stats-verified">{t('verified.title')}</span>} />
          <TimeChart
            kind="line"
            summary={t('verified.summary')}
            categories={categories}
            table={table}
            series={[
              {
                key: 'verifiedBrands',
                label: t('verified.label'),
                color: 'var(--color-neutral-900)',
                values: stats.days.map((d) => d.verifiedBrands),
              },
            ]}
          />
        </Card>
      </div>

      <Card as="section" aria-labelledby="stats-flow" className="flex flex-col gap-4">
        <SectionHeading title={<span id="stats-flow">{t('flow.title')}</span>} />
        <div className="grid gap-6 lg:grid-cols-3">
          {small.map((item) => (
            <div key={item.key} className="flex flex-col gap-2">
              <h3 className="text-sm font-medium text-neutral-900">{t(`flow.${item.key}`)}</h3>
              <TimeChart
                kind="line"
                height={160}
                summary={t(`flow.${item.key}Summary`)}
                categories={categories}
                table={table}
                series={[
                  {
                    key: item.key,
                    label: t(`flow.${item.key}`),
                    color: item.color,
                    values: [...item.values],
                  },
                ]}
              />
            </div>
          ))}
        </div>
        <p className="text-sm text-neutral-600">
          {t('flow.firstResponse', { days: stats.firstResponseDays })}
        </p>
      </Card>
    </>
  );
}

export async function BreakdownCards({ stats }: { stats: AdminStats }) {
  const [t, tIndustry, locale] = await Promise.all([
    getTranslations('adminStats.breakdown'),
    getTranslations('job.type'),
    getLocale(),
  ]);
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card as="section" aria-labelledby="stats-categories" className="flex flex-col gap-4">
        <SectionHeading title={<span id="stats-categories">{t('categories')}</span>} />
        <BarList
          color="var(--color-chart-1)"
          items={stats.categories.map((row) => ({
            key: row.key,
            label: tIndustry(row.key),
            value: row.count,
          }))}
        />
      </Card>
      <Card as="section" aria-labelledby="stats-platforms" className="flex flex-col gap-4">
        <SectionHeading title={<span id="stats-platforms">{t('platforms')}</span>} />
        <BarList
          color="var(--color-chart-1)"
          items={stats.platforms.map((row) => ({
            key: row.key,
            label: t(`platformNames.${row.key}`),
            value: row.count,
          }))}
        />
      </Card>
      <Card as="section" aria-labelledby="stats-countries" className="flex flex-col gap-4">
        <SectionHeading title={<span id="stats-countries">{t('countries')}</span>} />
        <BarList
          color="var(--color-chart-1)"
          items={stats.countries.map((row) => ({
            key: row.key,
            label: row.key === 'other' ? t('otherCountries') : (regionNames.of(row.key) ?? row.key),
            value: row.count,
          }))}
        />
      </Card>
    </div>
  );
}

function DefinitionRows({ rows }: { rows: Array<[string, string]> }) {
  return (
    <dl className="flex flex-col">
      {rows.map(([label, value]) => (
        <div
          key={label}
          className="flex items-baseline justify-between gap-4 border-b border-neutral-200 py-3 text-sm last:border-b-0"
        >
          <dt className="text-neutral-600">{label}</dt>
          <dd className="font-medium text-neutral-900 tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export async function OperationsCards({ stats }: { stats: AdminStats }) {
  const [t, locale] = await Promise.all([getTranslations('adminStats.ops'), getLocale()]);
  const { operations: ops, consent } = stats;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card as="section" aria-labelledby="stats-ops" className="flex flex-col gap-2">
        <SectionHeading title={<span id="stats-ops">{t('title')}</span>} />
        <DefinitionRows
          rows={[
            [t('openChatRooms'), String(ops.openChatRooms)],
            [t('offerAcceptRate'), percent(ops.offerAcceptRate, locale)],
            [
              t('reports'),
              t('reportsValue', { received: ops.reportsReceived, handled: ops.reportsHandled }),
            ],
            [t('verificationDays'), t('days', { days: ops.verificationApprovalDays })],
          ]}
        />
      </Card>
      <Card as="section" aria-labelledby="stats-consent" className="flex flex-col gap-2">
        <SectionHeading title={<span id="stats-consent">{t('consentTitle')}</span>} />
        <DefinitionRows
          rows={[
            [t('activityEmail'), percent(consent.activityEmail, locale)],
            [t('promoEmail'), percent(consent.promoEmail, locale)],
            [t('marketingData'), percent(consent.marketingData, locale)],
          ]}
        />
      </Card>
    </div>
  );
}

export async function TopJobsCard({ stats }: { stats: AdminStats }) {
  const [t, locale] = await Promise.all([getTranslations('adminStats.topJobs'), getLocale()]);
  const nf = new Intl.NumberFormat(locale);
  return (
    <Card as="section" aria-labelledby="stats-top" className="flex flex-col gap-4">
      <SectionHeading title={<span id="stats-top">{t('title')}</span>} />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] text-left text-sm">
          <thead className="text-xs text-neutral-500">
            <tr className="border-b border-neutral-200">
              <th className="py-2 pr-4 font-normal">{t('job')}</th>
              <th className="py-2 pr-4 font-normal">{t('brand')}</th>
              <th className="py-2 pr-4 text-right font-normal">{t('views')}</th>
              <th className="py-2 pr-4 text-right font-normal">{t('applications')}</th>
              <th className="py-2 pr-4 text-right font-normal">{t('conversion')}</th>
              <th className="py-2 text-right font-normal">{t('selections')}</th>
            </tr>
          </thead>
          <tbody>
            {stats.topJobs.map((job) => (
              <tr key={job.id} className="border-b border-neutral-200 last:border-b-0">
                <td className="py-3 pr-4">
                  <Link
                    href={`/jobs/${job.id}`}
                    className="font-medium text-neutral-900 underline-offset-4 hover:underline"
                  >
                    {job.title}
                  </Link>
                </td>
                <td className="py-3 pr-4 text-neutral-900">{job.brandName}</td>
                <td className="py-3 pr-4 text-right text-neutral-900 tabular-nums">
                  {job.views === null ? '—' : nf.format(job.views)}
                </td>
                <td className="py-3 pr-4 text-right text-neutral-900 tabular-nums">
                  {job.applications}
                </td>
                <td className="py-3 pr-4 text-right text-neutral-900 tabular-nums">
                  {job.views ? percent(job.applications / job.views, locale, 1) : '—'}
                </td>
                <td className="py-3 text-right text-neutral-900 tabular-nums">{job.selections}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
