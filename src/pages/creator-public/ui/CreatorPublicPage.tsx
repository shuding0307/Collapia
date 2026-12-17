import { ArrowLeft } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { ChatRequestForm, OfferForm } from '@/features/contact-creator';
import { ReportButton } from '@/features/report-content';
import {
  CreatorAccounts,
  CreatorBio,
  CreatorExperiences,
  CreatorPortfolio,
  CreatorPublicHeader,
  CreatorReviews,
} from '@/entities/creator';
import {
  getCreatorByHandle,
  getCreatorContact,
  listCreatorReviews,
} from '@/entities/creator/server';
import { listOrgJobs } from '@/entities/job/server';
import { getOrganizationBySlug } from '@/entities/org/server';
import { getViewer } from '@/entities/viewer';
import { REVIEWS_ENABLED } from '@/shared/config/features';
import { Link, type Locale } from '@/shared/i18n';
import { buttonStyles, Card, Notice, PageContainer } from '@/shared/ui';

interface Props {
  params: Promise<{ locale: string; handle: string }>;
}

// 06-1 크리에이터 프로필 보기. 본인·인증된 회사·매니저·관리자는 전체를, 그 밖의 사람은 기본 정보만 본다 (spec/profiles.md).
// 연락처(이메일·전화)와 지원서에 붙인 비공개 샘플은 어디에도 나오지 않는다. 쿠키를 읽으므로 <Suspense> 안에서 쓴다.
export async function CreatorPublicPage({ params }: Props) {
  const { locale, handle } = await params;
  setRequestLocale(locale as Locale);

  const [profile, viewer] = await Promise.all([getCreatorByHandle(handle), getViewer()]);
  if (!profile) notFound();

  const orgs = viewer
    ? await Promise.all(viewer.orgs.map((item) => getOrganizationBySlug(item.slug)))
    : [];
  const isSelf = viewer?.role === 'creator' && viewer.profileHref === `/creators/${profile.handle}`;
  const isBrandMember = viewer?.role === 'company' || viewer?.role === 'manager';
  const isVerifiedBrand = isBrandMember && orgs.some((org) => org?.verification.isVerified);
  const isAdmin = viewer?.role === 'admin';
  const isLimited = isVerifiedBrand && profile.viewLimited === true;
  const canSeeAll = (isSelf || isVerifiedBrand || isAdmin) && !isLimited;

  // 채팅 요청·제안은 브랜드 이름으로 보낸다. 매니저는 대행하는 브랜드 중에서 고르고, 인증된 브랜드만 쓸 수 있다.
  const brands = orgs.flatMap((org) =>
    org ? [{ id: org.id, name: org.name, isVerified: org.verification.isVerified }] : [],
  );
  const verifiedBrands = brands.filter((brand) => brand.isVerified);

  const [t, reviews, contactStates, jobLists] = await Promise.all([
    getTranslations('creatorPublic'),
    canSeeAll && REVIEWS_ENABLED ? listCreatorReviews(profile.handle) : null,
    isVerifiedBrand
      ? Promise.all(
          verifiedBrands.map(
            async (brand) => [brand.id, await getCreatorContact(profile.handle, brand.id)] as const,
          ),
        )
      : [],
    isVerifiedBrand ? Promise.all(verifiedBrands.map((brand) => listOrgJobs(brand.id))) : [],
  ]);
  const jobs = jobLists.flat().map((job) => ({ id: job.id, title: job.title, orgId: job.org.id }));

  return (
    <PageContainer className="flex flex-col gap-6">
      {isVerifiedBrand ? (
        <Link
          href="/creators"
          className="inline-flex w-fit items-center gap-1 text-sm text-neutral-600 underline underline-offset-4 hover:text-neutral-900"
        >
          <ArrowLeft aria-hidden size={14} strokeWidth={1.5} />
          {t('back')}
        </Link>
      ) : null}

      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <CreatorPublicHeader profile={profile} showRate={canSeeAll} />
          {canSeeAll ? (
            <>
              <CreatorBio bio={profile.bio} />
              <CreatorAccounts accounts={profile.socialAccounts} />
              <CreatorPortfolio items={profile.portfolio} />
              <CreatorExperiences
                experiences={profile.experiences}
                accounts={profile.socialAccounts}
              />
              {reviews && <CreatorReviews summary={reviews} />}
              <p className="rounded-control border border-dashed border-neutral-300 px-4 py-3 text-sm text-neutral-600">
                {t('privacyNote')}
              </p>
            </>
          ) : (
            <Notice>
              {isLimited
                ? t('limited')
                : viewer
                  ? isBrandMember
                    ? t('locked.unverified')
                    : t('locked.other')
                  : t('locked.guest')}
            </Notice>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          {isVerifiedBrand && (
            <>
              <ChatRequestForm
                handle={profile.handle}
                brands={brands}
                jobs={jobs}
                initialStates={Object.fromEntries(
                  contactStates.map(([orgId, contact]) => [orgId, contact.state]),
                )}
                initialRooms={Object.fromEntries(
                  contactStates.flatMap(([orgId, contact]) =>
                    contact.conversationId ? [[orgId, contact.conversationId]] : [],
                  ),
                )}
              />
              <OfferForm handle={profile.handle} brands={verifiedBrands} jobs={jobs} />
              <ReportButton
                target={{ type: 'user', id: profile.handle }}
                className={buttonStyles({ isFullWidth: true })}
              >
                {t('report')}
              </ReportButton>
            </>
          )}
          {isSelf && (
            <Card className="flex flex-col gap-3 p-5">
              <h2 className="text-lg font-semibold text-neutral-900">{t('self.title')}</h2>
              <p className="text-sm leading-relaxed text-neutral-600">{t('self.body')}</p>
              <Link
                href="/me/profile"
                className={buttonStyles({ variant: 'primary', isFullWidth: true })}
              >
                {t('self.edit')}
              </Link>
            </Card>
          )}
          {isAdmin && (
            <Card className="flex flex-col gap-3 p-5">
              <h2 className="text-lg font-semibold text-neutral-900">{t('admin.title')}</h2>
              <p className="text-sm leading-relaxed text-neutral-600">{t('admin.body')}</p>
            </Card>
          )}
          {isBrandMember && !isVerifiedBrand && (
            <Card className="flex flex-col gap-3 p-5">
              <p className="text-sm leading-relaxed text-neutral-600">{t('locked.apply')}</p>
              <Link href="/me/verify" className={buttonStyles({ isFullWidth: true })}>
                {t('locked.applyButton')}
              </Link>
            </Card>
          )}
        </aside>
      </div>
    </PageContainer>
  );
}
