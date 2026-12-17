import { getTranslations, setRequestLocale } from 'next-intl/server';

import { MyApplicationsBoard } from '@/widgets/my-applications';
import { MY_APPLICATION_TABS, type MyApplicationTab } from '@/entities/application';
import { listMyApplications } from '@/entities/application/server';
import { getViewer } from '@/entities/viewer';
import { redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseTab(value: string | string[] | undefined): MyApplicationTab {
  const raw = Array.isArray(value) ? value[0] : value;
  return MY_APPLICATION_TABS.find((tab) => tab === raw) ?? 'all';
}

// 12 내 지원 현황. 크리에이터만 볼 수 있다. params·searchParams 는 호출하는 쪽의 <Suspense> 안에서 읽는다.
export async function MyApplicationsPage({ params, searchParams }: Props) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale as Locale);

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/me/applications'), locale: locale as Locale });
  if (viewer?.role !== 'creator') redirect({ href: '/', locale: locale as Locale });

  const [t, cards] = await Promise.all([
    getTranslations('myApplications'),
    listMyApplications(viewer?.id ?? ''),
  ]);

  return (
    <PageContainer size="medium" className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
      <MyApplicationsBoard initialCards={cards} tab={parseTab(query.tab)} />
    </PageContainer>
  );
}
