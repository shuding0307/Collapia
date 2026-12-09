import { getTranslations, setRequestLocale } from 'next-intl/server';

import { listAdminUsers } from '@/entities/admin/server';
import { getViewer, requireMfa } from '@/entities/viewer';
import { redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { PageContainer, PageHeader } from '@/shared/ui';
import { UsersBoard } from '@/widgets/admin-users';

interface Props {
  params: Promise<{ locale: string }>;
}

// A4 회원 관리. 관리자만 볼 수 있다. 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function AdminUsersPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/admin/users'), locale: locale as Locale });
  if (viewer?.role !== 'admin') redirect({ href: '/', locale: locale as Locale });
  await requireMfa(viewer, '/admin/users', locale as Locale);

  const [t, users] = await Promise.all([
    getTranslations('adminUsers'),
    listAdminUsers(viewer?.id ?? ''),
  ]);

  return (
    <PageContainer className="flex flex-col gap-6">
      <PageHeader title={t('title')} />
      <UsersBoard initialUsers={users} />
      <p className="text-sm text-neutral-500">{t('privacyNote')}</p>
    </PageContainer>
  );
}
