import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { JobCreateForm, loadJobDraft, loadOpenJob } from '@/features/create-job';
import { getViewer } from '@/entities/viewer';
import { redirect, type Locale } from '@/shared/i18n';
import { isUuid } from '@/shared/lib';
import { PageContainer } from '@/shared/ui';

import { listPostingOrgs } from './postingOrgs';

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

// 07 게시 중 공고 수정. 그 공고 브랜드의 회사·매니저만 고친다. 임시저장은 "이어서 작성"으로 보내고, 마감한 공고는 고칠 수 없다.
// 목업 공고(미리보기 역할)는 저장할 곳이 없어 공고 상세로 돌려보낸다. params 는 호출하는 쪽의 <Suspense> 안에서 읽는다.
export async function JobEditPage({ params }: Props) {
  const { locale, id } = await params;
  const typedLocale = locale as Locale;
  setRequestLocale(typedLocale);

  const viewer = await getViewer();
  if (!viewer) redirect({ href: '/login', locale: typedLocale });
  if (viewer?.role !== 'company' && viewer?.role !== 'manager')
    redirect({ href: '/', locale: typedLocale });
  if (!isUuid(id) || !isUuid(viewer?.id ?? ''))
    redirect({ href: `/jobs/${id}`, locale: typedLocale });

  const [t, job, orgs] = await Promise.all([
    getTranslations('jobCreate'),
    loadOpenJob(id),
    listPostingOrgs(viewer?.orgs ?? []),
  ]);
  if (!job) {
    if (await loadJobDraft(id))
      redirect({ href: `/studio/jobs/new?draft=${id}`, locale: typedLocale });
    notFound();
  }
  // 게시 중 공고는 누구나 읽을 수 있어서, 내 브랜드의 공고인지 따로 확인한다 (저장은 RLS 가 다시 막는다)
  if (!orgs.some((org) => org.id === job.draft.orgId))
    redirect({ href: `/jobs/${id}`, locale: typedLocale });

  return (
    <PageContainer className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-neutral-900">{t('editTitle')}</h1>
      <JobCreateForm
        orgs={orgs}
        managerName={viewer?.role === 'manager' ? viewer.name : null}
        initial={{ jobId: id, draft: job.draft }}
        locks={{ lockedQuestionIds: job.lockedQuestionIds }}
      />
    </PageContainer>
  );
}
