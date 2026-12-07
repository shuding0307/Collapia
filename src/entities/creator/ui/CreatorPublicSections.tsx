import { ExternalLink } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { Badge, Card, StarRating } from '@/shared/ui';

import { toSocialHandle } from '../lib/socialHandle';
import type { CreatorReviewSummary } from '../model/review';
import type { Experience, PortfolioItem, SocialAccount } from '../model/types';

function SectionCard({
  id,
  title,
  aside,
  children,
}: {
  id: string;
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card as="section" aria-labelledby={id} className="flex flex-col gap-4 p-5 md:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={id} className="text-lg font-semibold text-neutral-900">
          {title}
        </h2>
        {aside && <span className="text-sm text-neutral-500">{aside}</span>}
      </div>
      {children}
    </Card>
  );
}

// 소개 (최대 300자)
export function CreatorBio({ bio }: { bio: string }) {
  const t = useTranslations('creatorPublic');
  if (!bio) return null;
  return (
    <SectionCard id="creator-bio" title={t('bio')}>
      <p className="text-sm leading-relaxed whitespace-pre-line text-neutral-700">{bio}</p>
    </SectionCard>
  );
}

// 계정 링크: 핸들을 누르면 해당 SNS 로 간다. 라벨(메인 계정 등)이 있으면 같이 보여준다.
export function CreatorAccounts({ accounts }: { accounts: SocialAccount[] }) {
  const t = useTranslations('creatorPublic.accounts');
  const tPlatform = useTranslations('job.platform');
  if (accounts.length === 0) return null;
  return (
    <SectionCard id="creator-accounts" title={t('title')}>
      <ul className="flex flex-col gap-2">
        {accounts.map((account) => (
          <li
            key={account.id}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-control border border-neutral-200 px-4 py-3"
          >
            <a
              href={account.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-900 underline underline-offset-4"
            >
              {tPlatform(account.platform)} {toSocialHandle(account.url)}
              <ExternalLink aria-hidden size={14} strokeWidth={1.5} />
            </a>
            {account.label && <Badge>{account.label}</Badge>}
            {account.description && (
              <span className="basis-full text-sm text-neutral-600">{account.description}</span>
            )}
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}

// 포트폴리오 영상: 링크로 받은 영상이라 지금은 새 탭으로 연다 (플레이어로 이 페이지에서 재생하는 건 링크 파이프라인 때).
export function CreatorPortfolio({ items }: { items: PortfolioItem[] }) {
  const t = useTranslations('creatorPublic.portfolio');
  const tPlatform = useTranslations('job.platform');
  if (items.length === 0) return null;
  return (
    <SectionCard
      id="creator-portfolio"
      title={t('title')}
      aside={t('count', { count: items.length })}
    >
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-full flex-col gap-2 rounded-control border border-neutral-200 p-3 transition-colors hover:border-neutral-400"
            >
              <span className="flex aspect-[9/12] items-center justify-center rounded-md bg-neutral-100 text-xs text-neutral-500">
                {item.platform ? tPlatform(item.platform) : t('play')}
              </span>
              <span className="flex items-start justify-between gap-1 text-sm text-neutral-900">
                {item.title}
                <ExternalLink aria-hidden size={14} strokeWidth={1.5} className="mt-0.5 shrink-0" />
              </span>
            </a>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}

function formatMonth(month: string) {
  return month.replace('-', '.');
}

function monthsBetween(start: string, end: string) {
  const [sy = 0, sm = 0] = start.split('-').map(Number);
  const [ey = 0, em = 0] = end.split('-').map(Number);
  return Math.max(1, (ey - sy) * 12 + (em - sm) + 1);
}

// 경험: 회사·프로젝트, 기간, 설명, 연결한 SNS 계정. 선정 경험 표시는 COLLAPIA 연동 뒤(5단계).
export function CreatorExperiences({
  experiences,
  accounts,
}: {
  experiences: Experience[];
  accounts: SocialAccount[];
}) {
  const t = useTranslations('creatorPublic.experiences');
  if (experiences.length === 0) return null;
  return (
    <SectionCard id="creator-experiences" title={t('title')}>
      <ul className="flex flex-col divide-y divide-neutral-200">
        {experiences.map((experience) => {
          const linked = accounts.filter((account) =>
            experience.socialAccountIds.includes(account.id),
          );
          return (
            <li key={experience.id} className="flex flex-col gap-1.5 py-4 first:pt-0 last:pb-0">
              <p className="text-base font-semibold text-neutral-900">
                {experience.companyName} · {experience.projectName}
              </p>
              <p className="text-sm text-neutral-500 tabular-nums">
                {formatMonth(experience.startMonth)} ~{' '}
                {experience.isCurrent || !experience.endMonth
                  ? t('present')
                  : `${formatMonth(experience.endMonth)} · ${t('months', {
                      count: monthsBetween(experience.startMonth, experience.endMonth),
                    })}`}
              </p>
              {experience.description && (
                <p className="text-sm text-neutral-700">{experience.description}</p>
              )}
              {linked.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {linked.map((account) => (
                    <li key={account.id}>
                      <a
                        href={account.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-6 items-center gap-1 rounded-md border border-neutral-200 px-2 text-xs text-neutral-600 hover:border-neutral-400"
                      >
                        {t('linked', { handle: toSocialHandle(account.url) })}
                        <ExternalLink aria-hidden size={12} strokeWidth={1.5} />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </SectionCard>
  );
}

// 브랜드 후기: 평균 별점은 후기 3개 이상일 때만 (프로필 전체를 볼 수 있는 사람에게만 보인다).
export function CreatorReviews({ summary }: { summary: CreatorReviewSummary }) {
  const t = useTranslations('creatorPublic.reviews');
  const locale = useLocale();
  const formatDate = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });

  return (
    <SectionCard
      id="creator-reviews"
      title={t('title')}
      aside={
        summary.count > 0 ? (
          <span className="flex items-center gap-2">
            {summary.average !== null && (
              <>
                <StarRating
                  value={summary.average}
                  label={t('ratingLabel', { rating: summary.average })}
                />
                <span className="font-medium text-neutral-900 tabular-nums">{summary.average}</span>
                <span aria-hidden>·</span>
              </>
            )}
            {t('count', { count: summary.count })}
          </span>
        ) : undefined
      }
    >
      {summary.count === 0 ? (
        <p className="text-sm text-neutral-600">{t('empty')}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-neutral-200">
          {summary.items.map((review) => (
            <li key={review.id} className="flex flex-col gap-1.5 py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-neutral-900">
                  {review.brandName} · {review.jobTitle}
                </p>
                <StarRating
                  value={review.rating}
                  label={t('ratingLabel', { rating: review.rating })}
                />
              </div>
              <p className="text-sm text-neutral-700">{review.body}</p>
              <p className="text-xs text-neutral-500">
                {formatDate.format(new Date(`${review.createdOn}T00:00:00Z`))}
              </p>
            </li>
          ))}
        </ul>
      )}
      {summary.count > 0 && summary.average === null && (
        <p className="text-xs text-neutral-500">{t('needMore')}</p>
      )}
    </SectionCard>
  );
}
