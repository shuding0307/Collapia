import { getTranslations, setRequestLocale } from 'next-intl/server';

import { listOrgJobs } from '@/entities/job';
import { getOrganizationBySlug } from '@/entities/org';
import { getViewer } from '@/entities/viewer';
import { Link, redirect, type Locale } from '@/shared/i18n';
import { buttonStyles, EmptyState, PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
}

// 상단 메뉴 "지원자 관리"의 시작점: 가장 최근 공고의 지원자 관리로 보낸다 (공고는 13 위쪽의 공고 선택으로 바꾼다).
// 공고별 진입은 공고 페이지(09)의 "지원자 관리" 버튼이다. 공고가 없으면 공고 등록을 안내한다.
export async function StudioJobsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const typedLocale = locale as Locale;

  const viewer = await getViewer();
  if (!viewer) redirect({ href: '/login', locale: typedLocale });
  if (viewer?.role !== 'company' && viewer?.role !== 'manager') {
    redirect({ href: '/', locale: typedLocale });
  }
  if (!viewer) return null;

  const orgs = await Promise.all(viewer.orgs.map((item) => getOrganizationBySlug(item.slug)));
  const jobs = (await Promise.all(orgs.map((org) => (org ? listOrgJobs(org.id) : []))))
    .flat()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const first = jobs[0];
  if (first) redirect({ href: `/studio/jobs/${first.id}/applicants`, locale: typedLocale });

  const t = await getTranslations('applicants');
  return (
    <PageContainer size="medium">
      <EmptyState
        title={t('noJobs.title')}
        description={t('noJobs.description')}
        action={
          <Link href="/studio/jobs/new" className={buttonStyles({ variant: 'primary' })}>
            {t('noJobs.post')}
          </Link>
        }
      />
    </PageContainer>
  );
}
