import { getTranslations, setRequestLocale } from 'next-intl/server';

import { DASHBOARD_RANGES, parseDashboardRange } from '@/entities/admin';
import { getAdminDashboard } from '@/entities/admin/server';
import { getViewer, requireMfa } from '@/entities/viewer';
import { redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { LinkTabs, PageContainer, PageHeader } from '@/shared/ui';

import { ActionLogCard } from './ActionLogCard';
import { FlowCard } from './FlowCard';
import { SummaryCards } from './SummaryCards';
import { TodoCard } from './TodoCard';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// A1 관리자 대시보드. 관리자만 볼 수 있다. 쿠키·쿼리를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function AdminDashboardPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/admin'), locale: locale as Locale });
  if (viewer?.role !== 'admin') redirect({ href: '/', locale: locale as Locale });
  await requireMfa(viewer, '/admin', locale as Locale);

  const raw = (await searchParams).range;
  const range = parseDashboardRange(typeof raw === 'string' ? raw : undefined);
  const [t, dashboard] = await Promise.all([
    getTranslations('adminDashboard'),
    getAdminDashboard(viewer?.id ?? '', range),
  ]);

  return (
    <PageContainer className="flex flex-col gap-6">
      <PageHeader
        title={t('title')}
        action={
          <LinkTabs
            variant="pill"
            label={t('range.label')}
            activeHref={`/admin?range=${range}`}
            items={DASHBOARD_RANGES.map((value) => ({
              href: `/admin?range=${value}`,
              label: t(`range.${value}`),
            }))}
          />
        }
      />
      <SummaryCards summary={dashboard.summary} flow={dashboard.flow} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
        <TodoCard todos={dashboard.todos} />
        <FlowCard flow={dashboard.flow} range={range} />
      </div>
      <ActionLogCard actions={dashboard.actions} />
    </PageContainer>
  );
}
