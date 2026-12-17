import { getTranslations, setRequestLocale } from 'next-intl/server';

import { CreatorProfileEditor } from '@/features/edit-creator-profile';
import { CreatorProfileCard } from '@/entities/creator';
import { getMyCreatorProfile } from '@/entities/creator/server';
import { getViewer } from '@/entities/viewer';
import { Link, redirect, type Locale } from '@/shared/i18n';
import { loginHref } from '@/shared/lib';
import { buttonStyles, PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string }>;
}

// 02 내 프로필 편집 (크리에이터). 매니저의 프로필(04) 편집은 /me/manager-profile. params 는 호출하는 쪽의 <Suspense> 안에서 읽는다.
export async function CreatorProfileEditPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/me/profile'), locale: locale as Locale });
  if (viewer?.role !== 'creator') redirect({ href: '/', locale: locale as Locale });

  if (!viewer) return null;

  const [t, profile] = await Promise.all([
    getTranslations('editProfile'),
    getMyCreatorProfile(viewer.id),
  ]);
  if (!profile) redirect({ href: '/', locale: locale as Locale });
  if (!profile) return null;

  return (
    <PageContainer className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-neutral-900">{t('title')}</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-24">
          <CreatorProfileCard
            profile={profile}
            footer={
              <Link
                href={`/creators/${profile.handle}`}
                className={buttonStyles({ isFullWidth: true })}
              >
                {t('viewMyProfile')}
              </Link>
            }
          />
        </div>
        <CreatorProfileEditor profile={profile} />
      </div>
    </PageContainer>
  );
}
