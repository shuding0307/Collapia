import { getTranslations, setRequestLocale } from 'next-intl/server';

import { listAdminReports } from '@/entities/admin';
import { getViewer } from '@/entities/viewer';
import { redirect, type Locale } from '@/shared/i18n';
import { PageContainer, PageHeader } from '@/shared/ui';
import { ReportsBoard } from '@/widgets/admin-reports';

interface Props {
  params: Promise<{ locale: string }>;
}

// A5 신고 처리. 관리자만 볼 수 있다. 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function AdminReportsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  const viewer = await getViewer();
  if (!viewer) redirect({ href: '/login', locale: locale as Locale });
  if (viewer?.role !== 'admin') redirect({ href: '/', locale: locale as Locale });

  const [t, reports] = await Promise.all([getTranslations('adminReports'), listAdminReports()]);

  return (
    <PageContainer className="flex flex-col gap-6">
      <PageHeader title={t('title')} />
      <ReportsBoard initialReports={reports} />
    </PageContainer>
  );
}
