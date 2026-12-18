import { ArrowLeft } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { getBrandIdentity } from '@/entities/collaboration/server';
import { getWarmupTemplate } from '@/entities/job/server';
import { getOrganizationById, readIsCreatorOfOwnerlessOrg } from '@/entities/org/server';
import { getViewer, requireMfa } from '@/entities/viewer';
import { BrandProfileForm } from '@/features/edit-brand-profile';
import { WarmupTemplateForm } from '@/features/edit-warmup-template';
import { BrandIdentitySettings } from '@/features/register-brand-identity';
import { Link, redirect, type Locale } from '@/shared/i18n';
import { isUuid, loginHref } from '@/shared/lib';
import { Card, PageContainer, SectionHeading } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string; orgId: string }>;
}

// 목업의 업종은 자유 글이라 선택지에 가장 가까운 것을 미리 골라 둔다. 5단계에서 업종을 키로 저장하면 지운다.
function guessIndustry(text: string) {
  if (/스킨|뷰티|화장/.test(text)) return 'beauty';
  if (/간식|식품|농산물|음료/.test(text)) return 'food';
  if (/패션|의류/.test(text)) return 'fashion';
  if (/게임/.test(text)) return 'game';
  if (/앱|서비스/.test(text)) return 'app';
  return '';
}

// 브랜드 설정. 그 브랜드의 멤버만 들어올 수 있고, 기본 정보·기본 웜업 템플릿은 owner · admin 이 고치고 신원정보는 멤버 모두 입력한다.
// 신원정보는 선정할 때 필요해서 여기서 미리 입력해 두면 선정 때 묻지 않는다 (policy/collaboration-agreement 흐름 1).
// params · 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function BrandSettingsPage({ params }: Props) {
  const { locale, orgId } = await params;
  setRequestLocale(locale as Locale);
  const typedLocale = locale as Locale;

  const viewer = await getViewer();
  if (!viewer)
    redirect({ href: loginHref(`/studio/brands/${orgId}/settings`), locale: typedLocale });
  const org = await getOrganizationById(orgId);
  if (!org) notFound();

  const membership = viewer?.orgs.find((item) => item.slug === org.slug);
  if (!membership) redirect({ href: `/brands/${org.slug}`, locale: typedLocale });
  if (membership?.role === 'owner') {
    await requireMfa(viewer, `/studio/brands/${orgId}/settings`, typedLocale);
  }
  // owner·admin, 또는 owner 가 없는 브랜드를 내가 만든 경우 (매니저가 만든 브랜드)
  const canEdit =
    membership?.role === 'owner' ||
    membership?.role === 'admin' ||
    (isUuid(org.id) &&
      isUuid(viewer?.id ?? '') &&
      (await readIsCreatorOfOwnerlessOrg(org.id, viewer?.id ?? '')));

  const [t, identity, warmupTemplate] = await Promise.all([
    getTranslations('brandSettings'),
    getBrandIdentity(org.slug),
    getWarmupTemplate(org.id),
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
      <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>

      <Card
        as="section"
        aria-labelledby="brand-profile-title"
        className="flex flex-col gap-5 p-5 md:p-6"
      >
        <SectionHeading
          title={<span id="brand-profile-title">{t('profile.title')}</span>}
          description={t('profile.description')}
        />
        <BrandProfileForm
          orgId={org.id}
          canEdit={canEdit}
          isNameLocked={org.verification.isVerified}
          initial={{
            name: org.name,
            description: org.description,
            website: org.website ?? '',
            industry: org.industryKey ?? guessIndustry(org.industry),
            country: org.country,
            countryText: org.countryText ?? '',
          }}
        />
      </Card>

      <Card
        as="section"
        aria-labelledby="brand-identity-title"
        className="flex flex-col gap-5 p-5 md:p-6"
      >
        <SectionHeading
          title={<span id="brand-identity-title">{t('identity.title')}</span>}
          description={t('identity.description')}
        />
        <BrandIdentitySettings orgSlug={org.slug} orgName={org.name} initial={identity} />
      </Card>

      <Card
        as="section"
        aria-labelledby="brand-warmup-title"
        className="flex flex-col gap-5 p-5 md:p-6"
      >
        <SectionHeading
          title={<span id="brand-warmup-title">{t('warmup.title')}</span>}
          description={t('warmup.description')}
        />
        <WarmupTemplateForm orgId={org.id} canEdit={canEdit} initial={warmupTemplate} />
      </Card>
    </PageContainer>
  );
}
