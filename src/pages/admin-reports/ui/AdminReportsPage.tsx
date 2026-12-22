import { getTranslations, setRequestLocale } from 'next-intl/server';

import { listAdminReports } from '@/entities/admin/server';
import { getViewer, requireMfa } from '@/entities/viewer';
import { redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { PageContainer, PageHeader } from '@/shared/ui';
import { ReportsBoard } from '@/widgets/admin-reports';

function seoulToday() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

interface Props {
  params: Promise<{ locale: string }>;
}

// A5 신고 처리. 관리자만 볼 수 있다. 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function AdminReportsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/admin/reports'), locale: locale as Locale });
  if (viewer?.role !== 'admin') redirect({ href: '/', locale: locale as Locale });
  await requireMfa(viewer, '/admin/reports', locale as Locale);

  const [t, reports] = await Promise.all([getTranslations('adminReports'), listAdminReports()]);
  // 분쟁 결과 기한 계산의 오늘 (서울 날짜)
  const today = seoulToday();

  return (
    <PageContainer className="flex flex-col gap-6">
      <PageHeader title={t('title')} />
      <ReportsBoard initialReports={reports} today={today} />
    </PageContainer>
  );
}
