import { useLocale, useTranslations } from 'next-intl';

import { Link } from '@/shared/i18n';
import { Card, StarRating } from '@/shared/ui';

import { MIN_REVIEWS_FOR_AVERAGE, type OrgReviewSummary } from '../model/types';

interface Props {
  summary: OrgReviewSummary;
}

// 크리에이터가 브랜드에게 쓴 공개 후기 (누구나 볼 수 있다, policy/feedback-and-reviews 누가 보나).
export function OrgReviews({ summary }: Props) {
  const t = useTranslations('org.reviews');
  const locale = useLocale();
  const formatDate = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });

  return (
    <Card
      as="section"
      aria-labelledby="org-reviews-title"
      className="flex flex-col gap-5 p-5 md:p-8"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="org-reviews-title" className="text-lg font-semibold text-neutral-900">
          {t('title')}
        </h2>
        {summary.count > 0 && (
          <p className="flex items-center gap-2 text-sm text-neutral-600">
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
          </p>
        )}
      </div>

      {summary.count > 0 && summary.average === null && (
        <p className="text-sm text-neutral-500">
          {t('needMore', { min: MIN_REVIEWS_FOR_AVERAGE })}
        </p>
      )}

      {summary.items.length === 0 ? (
        <p className="text-sm text-neutral-500">{t('empty')}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-neutral-200">
          {summary.items.map((review) => (
            <li key={review.id} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <StarRating
                  value={review.rating}
                  label={t('ratingLabel', { rating: review.rating })}
                />
                <span className="font-medium text-neutral-900">{review.creatorName}</span>
                <span aria-hidden className="text-neutral-300">
                  ·
                </span>
                <span className="text-neutral-500">{review.jobTitle}</span>
                <span className="text-neutral-500 tabular-nums md:ml-auto">
                  {formatDate.format(new Date(`${review.createdOn}T00:00:00Z`))}
                </span>
              </div>
              <p className="leading-relaxed text-neutral-700">{review.body}</p>
              <Link
                href={`/report?review=${review.id}`}
                className="self-start text-xs text-neutral-500 underline underline-offset-2 hover:text-neutral-900"
              >
                {t('report')}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
