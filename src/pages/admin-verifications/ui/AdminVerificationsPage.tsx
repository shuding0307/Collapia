import { getTranslations, setRequestLocale } from 'next-intl/server';

import { listVerificationRequests } from '@/entities/admin/server';
import { getViewer, requireMfa } from '@/entities/viewer';
import { redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { PageContainer, PageHeader } from '@/shared/ui';
import { VerificationBoard } from '@/widgets/admin-verification';

interface Props {
  params: Promise<{ locale: string }>;
}

// A2 인증 요청. 관리자만 볼 수 있다. 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function AdminVerificationsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/admin/verifications'), locale: locale as Locale });
  if (viewer?.role !== 'admin') redirect({ href: '/', locale: locale as Locale });
  await requireMfa(viewer, '/admin/verifications', locale as Locale);

  const [t, requests] = await Promise.all([
    getTranslations('adminVerify'),
    listVerificationRequests(viewer?.id ?? ''),
  ]);

  return (
    <PageContainer className="flex flex-col gap-6">
      <PageHeader title={t('title')} />
      <VerificationBoard initialRequests={requests} />
    </PageContainer>
  );
}
