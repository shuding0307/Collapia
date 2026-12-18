import { getTranslations, setRequestLocale } from 'next-intl/server';

import { listStudioJobs } from '@/entities/job/server';
import { getOrganizationBySlug } from '@/entities/org/server';
import { getViewer } from '@/entities/viewer';
import { Link, redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { buttonStyles, EmptyState, LinkTabs, PageContainer } from '@/shared/ui';

import { StudioJobRowCard } from './StudioJobRowCard';

const TABS = ['all', 'open', 'draft', 'closed'] as const;
type Tab = (typeof TABS)[number];

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseTab(value: string | string[] | undefined): Tab {
  const raw = Array.isArray(value) ? value[0] : value;
  return TABS.find((tab) => tab === raw) ?? 'all';
}

function tabHref(tab: Tab) {
  return tab === 'all' ? '/studio/jobs' : `/studio/jobs?tab=${tab}`;
}

// 내/브랜드 공고 목록: 지원자 관리(13)로 들어가는 곳. 회사·매니저만 보고, 연결된 브랜드의 공고가 보인다.
// params · searchParams · 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function StudioJobsPage({ params, searchParams }: Props) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale as Locale);
  const typedLocale = locale as Locale;

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/studio/jobs'), locale: typedLocale });
  if (viewer?.role !== 'company' && viewer?.role !== 'manager') {
    redirect({ href: '/', locale: typedLocale });
  }
  if (!viewer) return null;

  const orgs = await Promise.all(viewer.orgs.map((item) => getOrganizationBySlug(item.slug)));
  const [t, jobs] = await Promise.all([
    getTranslations('studioJobs'),
    listStudioJobs(orgs.flatMap((org) => (org ? [org.id] : []))),
  ]);
  const tab = parseTab(query.tab);
  const counts: Record<Tab, number> = {
    all: jobs.length,
    open: jobs.filter((job) => job.status === 'open').length,
    draft: jobs.filter((job) => job.status === 'draft').length,
    closed: jobs.filter((job) => job.status === 'closed').length,
  };
  // 임시저장은 맨 위로 (그 안에서는 최신순 그대로)
  const visible = jobs
    .filter((job) => tab === 'all' || job.status === tab)
    .sort((a, b) => Number(b.status === 'draft') - Number(a.status === 'draft'));

  return (
    <PageContainer size="medium" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
          <p className="text-sm text-neutral-600">{t('intro')}</p>
        </div>
        <Link href="/studio/jobs/new" className={buttonStyles({ variant: 'primary' })}>
          {t('post')}
        </Link>
      </div>
      <LinkTabs
        variant="pill"
        label={t('tabs.label')}
        activeHref={tabHref(tab)}
        items={TABS.map((value) => ({
          href: tabHref(value),
          label: t(`tabs.${value}`),
          count: counts[value],
        }))}
      />
      {visible.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {visible.map((job) => (
            <li key={job.id}>
              <StudioJobRowCard job={job} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={t(`empty.${tab}`)}
          action={
            <Link href="/studio/jobs/new" className={buttonStyles({ size: 'sm' })}>
              {t('post')}
            </Link>
          }
        />
      )}
    </PageContainer>
  );
}
