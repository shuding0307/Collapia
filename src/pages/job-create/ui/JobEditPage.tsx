import { getTranslations, setRequestLocale } from 'next-intl/server';

import { canEditOpenJob, JobCreateForm, loadOpenJobForEdit } from '@/features/create-job';
import { getViewer } from '@/entities/viewer';
import { redirect, type Locale } from '@/shared/i18n';
import { isUuid, loginHref } from '@/shared/lib';
import { PageContainer } from '@/shared/ui';

import { loadPostingOrgs } from './loadPostingOrgs';

interface Props {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// 07 게시한 공고 수정 (지원자가 생기기 전까지). 그 브랜드의 회사·매니저만, 게시 중이고 지원이 없을 때만 열린다.
// 조건에 맞지 않으면 공고 상세로 돌려보낸다 (지원이 생겼거나 마감됐거나 다른 브랜드의 공고). 실제로 막는 건 DB 의 update_open_job.
export async function JobEditPage({ params, searchParams }: Props) {
  const [{ locale, id }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale as Locale);
  const detailHref = { href: `/jobs/${id}`, locale: locale as Locale };

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref(`/studio/jobs/${id}/edit`), locale: locale as Locale });
  if (viewer?.role !== 'company' && viewer?.role !== 'manager') redirect(detailHref);
  if (!isUuid(id)) redirect(detailHref);

  const [t, orgs, draft, isEditable] = await Promise.all([
    getTranslations('jobCreate'),
    viewer ? loadPostingOrgs(viewer) : [],
    loadOpenJobForEdit(id),
    canEditOpenJob(id),
  ]);
  if (!draft || !isEditable || !orgs.some((org) => org.id === draft.orgId)) redirect(detailHref);

  const stepParam = Array.isArray(query.step) ? query.step[0] : query.step;

  return (
    <PageContainer className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-neutral-900">{t('editTitle')}</h1>
      <JobCreateForm
        orgs={orgs}
        managerName={viewer?.role === 'manager' ? viewer.name : null}
        initial={draft ? { jobId: id, draft } : undefined}
        initialStep={stepParam === '2' ? 2 : 1}
        editJobId={id}
      />
    </PageContainer>
  );
}
