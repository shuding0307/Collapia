import { getTranslations, setRequestLocale } from 'next-intl/server';

import { listAdminFeedback } from '@/entities/admin/server';
import { getViewer, requireMfa } from '@/entities/viewer';
import { redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { PageContainer, PageHeader } from '@/shared/ui';
import { FeedbackBoard } from '@/widgets/admin-feedback';

interface Props {
  params: Promise<{ locale: string }>;
}

// A7 의견함. 관리자만 볼 수 있다. 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function AdminFeedbackPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/admin/feedback'), locale: locale as Locale });
  if (viewer?.role !== 'admin') redirect({ href: '/', locale: locale as Locale });
  await requireMfa(viewer, '/admin/feedback', locale as Locale);

  const [t, items] = await Promise.all([
    getTranslations('adminFeedback'),
    listAdminFeedback(viewer?.id ?? ''),
  ]);

  return (
    <PageContainer className="flex flex-col gap-6">
      <PageHeader title={t('title')} />
      <FeedbackBoard initialFeedback={items} />
    </PageContainer>
  );
}
