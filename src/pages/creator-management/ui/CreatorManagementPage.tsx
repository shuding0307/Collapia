import { getTranslations, setRequestLocale } from 'next-intl/server';

import { listBrandCollaborations } from '@/entities/collaboration/server';
import { getViewer } from '@/entities/viewer';
import { redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { PageContainer } from '@/shared/ui';
import { CreatorManagement } from '@/widgets/creator-management';

interface Props {
  /** id: 알림 링크(/studio/creators/[id])로 들어오면 그 협업의 상세 패널을 연다 */
  params: Promise<{ locale: string; id?: string }>;
}

// 14 크리에이터 관리. 선정한 크리에이터를 한곳에서 관리하는 회사·매니저용 화면 (연결된 브랜드의 협업만 보인다).
// 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function CreatorManagementPage({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale as Locale);
  const typedLocale = locale as Locale;

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/studio/creators'), locale: typedLocale });
  if (viewer?.role !== 'company' && viewer?.role !== 'manager') {
    redirect({ href: '/', locale: typedLocale });
  }
  if (!viewer) return null;

  const [t, collaborations] = await Promise.all([
    getTranslations('collabs'),
    listBrandCollaborations({ id: viewer.id, orgSlugs: viewer.orgs.map((org) => org.slug) }),
  ]);

  return (
    <PageContainer className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-neutral-600">{t('intro')}</p>
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
      </div>
      <CreatorManagement initial={collaborations} initialOpenId={id} />
    </PageContainer>
  );
}
