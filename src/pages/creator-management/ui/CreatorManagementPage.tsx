import { getTranslations, setRequestLocale } from 'next-intl/server';

import { listCollaborations } from '@/entities/collaboration';
import { getViewer } from '@/entities/viewer';
import { redirect, type Locale } from '@/shared/i18n';
import { PageContainer } from '@/shared/ui';
import { CreatorManagement } from '@/widgets/creator-management';

interface Props {
  params: Promise<{ locale: string }>;
}

// 14 크리에이터 관리. 선정한 크리에이터를 한곳에서 관리하는 회사·매니저용 화면 (연결된 브랜드의 협업만 보인다).
// 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function CreatorManagementPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const typedLocale = locale as Locale;

  const viewer = await getViewer();
  if (!viewer) redirect({ href: '/login', locale: typedLocale });
  if (viewer?.role !== 'company' && viewer?.role !== 'manager') {
    redirect({ href: '/', locale: typedLocale });
  }
  if (!viewer) return null;

  const [t, collaborations] = await Promise.all([
    getTranslations('collabs'),
    listCollaborations(viewer.orgs.map((org) => org.slug)),
  ]);

  return (
    <PageContainer className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-neutral-600">{t('intro')}</p>
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
      </div>
      <CreatorManagement initial={collaborations} />
    </PageContainer>
  );
}
