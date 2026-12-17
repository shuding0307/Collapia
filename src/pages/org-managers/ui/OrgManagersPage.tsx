import { ArrowLeft } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { MANAGER_TABS, ManagersBoard, type ManagerTab } from '@/features/manage-org-managers';
import { listOrgConnections } from '@/entities/org/server';
import { getOrganizationById } from '@/entities/org/server';
import { getViewer, requireMfa } from '@/entities/viewer';
import { Link, redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string; orgId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseTab(value: string | string[] | undefined): ManagerTab {
  const raw = Array.isArray(value) ? value[0] : value;
  return MANAGER_TABS.find((tab) => tab === raw) ?? 'requests';
}

// 05-1 담당 매니저 관리. 그 브랜드의 owner · admin 만 들어올 수 있다. params · searchParams 는 호출하는 쪽의 <Suspense> 안에서 읽는다.
export async function OrgManagersPage({ params, searchParams }: Props) {
  const [{ locale, orgId }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale as Locale);
  const typedLocale = locale as Locale;

  const viewer = await getViewer();
  if (!viewer)
    redirect({ href: loginHref(`/studio/brands/${orgId}/managers`), locale: typedLocale });
  const org = await getOrganizationById(orgId);
  if (!org) notFound();

  const role = viewer?.orgs.find((item) => item.slug === org.slug)?.role;
  if (role !== 'owner' && role !== 'admin') {
    redirect({ href: `/brands/${org.slug}`, locale: typedLocale });
  }
  if (role === 'owner') {
    await requireMfa(viewer, `/studio/brands/${orgId}/managers`, typedLocale, {
      skippable: true,
    });
  }

  const [t, connections] = await Promise.all([
    getTranslations('orgManagers'),
    listOrgConnections(org.id),
  ]);

  return (
    <PageContainer size="medium" className="flex flex-col gap-6">
      <Link
        href={`/brands/${org.slug}`}
        className="inline-flex w-fit items-center gap-1 text-sm text-neutral-600 underline underline-offset-4 hover:text-neutral-900"
      >
        <ArrowLeft aria-hidden size={14} strokeWidth={1.5} />
        {t('back', { brand: org.name })}
      </Link>
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
        <p className="text-sm leading-relaxed text-neutral-600">
          {org.verification.isVerified
            ? t('introVerified', { brand: org.name })
            : t('introUnverified', { brand: org.name })}
        </p>
      </div>
      <ManagersBoard
        orgId={org.id}
        orgName={org.name}
        initial={connections}
        tab={parseTab(query.tab)}
      />
    </PageContainer>
  );
}
