import { getTranslations, setRequestLocale } from 'next-intl/server';

import { JobCreateForm, loadJobDraft, loadJobForCopy } from '@/features/create-job';
import { getViewer } from '@/entities/viewer';
import { redirect, type Locale } from '@/shared/i18n';
import { isUuid, loginHref } from '@/shared/lib';
import { PageContainer } from '@/shared/ui';

import { loadPostingOrgs } from './loadPostingOrgs';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// 07 새 공고 등록. 회사·매니저만 들어올 수 있고, 연결된(active) 브랜드 중에서 고른다. params 는 호출하는 쪽의 <Suspense> 안에서 읽는다.
export async function JobCreatePage({ params, searchParams }: Props) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale as Locale);

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/studio/jobs/new'), locale: locale as Locale });
  if (viewer?.role !== 'company' && viewer?.role !== 'manager')
    redirect({ href: '/', locale: locale as Locale });

  const [t, orgs] = await Promise.all([
    getTranslations('jobCreate'),
    viewer ? loadPostingOrgs(viewer) : [],
  ]);

  // 임시저장 "이어서 작성": 주소의 draft 가 내 브랜드의 임시저장이면 그 내용으로 폼을 채운다.
  const draftParam = Array.isArray(query.draft) ? query.draft[0] : query.draft;
  const draftId = draftParam && isUuid(draftParam) ? draftParam : null;
  const draft = draftId ? await loadJobDraft(draftId) : null;
  // "이 내용으로 새 공고 쓰기": 주소의 from 이 내 브랜드의 공고면 그 내용을 새 글의 시작값으로 가져온다 (임시저장을 이어 쓰는 중이면 쓰지 않는다).
  // 게시 중 공고는 누구나 읽을 수 있으므로 다른 브랜드의 공고는 가져오지 않는다.
  const fromParam = Array.isArray(query.from) ? query.from[0] : query.from;
  const fromId = !draftId && fromParam && isUuid(fromParam) ? fromParam : null;
  const copied = fromId ? await loadJobForCopy(fromId) : null;
  const copy = copied && orgs.some((org) => org.id === copied.orgId) ? copied : null;
  // 두 단계 중 어디서 이어서 쓸지 (step=2 는 임시저장이 있을 때만)
  const stepParam = Array.isArray(query.step) ? query.step[0] : query.step;

  return (
    <PageContainer className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
      <JobCreateForm
        orgs={orgs}
        managerName={viewer?.role === 'manager' ? viewer.name : null}
        initial={
          draft && draftId
            ? { jobId: draftId, draft }
            : copy
              ? { jobId: null, draft: copy }
              : undefined
        }
        isCopy={Boolean(copy)}
        initialStep={draft && stepParam === '2' ? 2 : 1}
      />
    </PageContainer>
  );
}
