import { getTranslations, setRequestLocale } from 'next-intl/server';

import { VerifyForm } from '@/features/verify-brand';
import { getOrganizationBySlug } from '@/entities/org/server';
import { getViewer, isBrandOwner, requireMfa } from '@/entities/viewer';
import { redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { Badge, PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
}

// 05 인증 배지 신청 (선택). 회사와 매니저만 들어올 수 있다. 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function VerifyPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const typedLocale = locale as Locale;

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/me/verify'), locale: typedLocale });
  if (viewer?.role !== 'company' && viewer?.role !== 'manager') {
    redirect({ href: '/', locale: typedLocale });
  }
  if (!viewer) return null;
  if (isBrandOwner(viewer))
    await requireMfa(viewer, '/me/verify', typedLocale, { skippable: true });

  const isCompany = viewer.role === 'company';
  // 내가 연결된 브랜드 (아직 인증되지 않은 것). 신청할 브랜드를 이름으로 찾는다.
  const [t, orgs] = await Promise.all([
    getTranslations('verify'),
    Promise.all(viewer.orgs.map((item) => getOrganizationBySlug(item.slug))),
  ]);
  const org = isCompany ? (orgs[0] ?? null) : null;
  const brands = orgs.flatMap((item) =>
    item && !item.verification.isVerified ? [{ id: item.id, name: item.name }] : [],
  );

  return (
    <PageContainer size="medium" className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
          <Badge>{t('optional')}</Badge>
        </div>
        <p className="text-sm leading-relaxed text-neutral-600">{t('intro')}</p>
      </div>
      <VerifyForm
        brands={brands}
        defaultBrandName={org?.name ?? ''}
        defaultWebsite={org?.website ?? ''}
        defaultRole={isCompany ? 'employee' : 'external'}
        laterHref={isCompany ? '/studio/jobs/new' : (viewer.profileHref ?? '/')}
        nextHref={isCompany ? '/studio/jobs/new' : '/me/brands'}
        nextLabel={isCompany ? t('status.nextCompany') : t('status.nextManager')}
      />
    </PageContainer>
  );
}
