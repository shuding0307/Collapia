import { getTranslations, setRequestLocale } from 'next-intl/server';

import { JobCreateForm, type PostingOrg } from '@/features/create-job';
import { listOrgJobs } from '@/entities/job/server';
import { getOrganizationBySlug } from '@/entities/org/server';
import { getViewer } from '@/entities/viewer';
import { redirect, type Locale } from '@/shared/i18n';
import { PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
}

// 07 새 공고 등록. 회사·매니저만 들어올 수 있고, 연결된(active) 브랜드 중에서 고른다. params 는 호출하는 쪽의 <Suspense> 안에서 읽는다.
export async function JobCreatePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  const viewer = await getViewer();
  if (!viewer) redirect({ href: '/login', locale: locale as Locale });
  if (viewer?.role !== 'company' && viewer?.role !== 'manager')
    redirect({ href: '/', locale: locale as Locale });

  const [t, orgs] = await Promise.all([
    getTranslations('jobCreate'),
    Promise.all(
      (viewer?.orgs ?? []).map(async (membership): Promise<PostingOrg | null> => {
        const org = await getOrganizationBySlug(membership.slug);
        if (!org) return null;
        return {
          id: org.id,
          name: org.name,
          isVerified: org.verification.isVerified,
          openJobCount: (await listOrgJobs(org.id)).length,
        };
      }),
    ),
  ]);

  return (
    <PageContainer className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
      <JobCreateForm
        orgs={orgs.filter((org): org is PostingOrg => org !== null)}
        managerName={viewer?.role === 'manager' ? viewer.name : null}
      />
    </PageContainer>
  );
}
