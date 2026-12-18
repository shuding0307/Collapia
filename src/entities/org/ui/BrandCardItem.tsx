import { Star } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { REVIEWS_ENABLED } from '@/shared/config/features';
import { Link } from '@/shared/i18n';
import { Avatar } from '@/shared/ui';

import { orgCountryLabel } from '../lib/countryLabel';
import type { BrandCard } from '../model/brandDirectory';

import { OrgVerifiedBadge } from './OrgVerifiedBadge';

interface Props {
  brand: BrandCard;
}

// 17 브랜드 카드: 로고, 이름, 인증 배지(인증된 브랜드만, 미인증은 표시 없음), 업종·국가, 진행 중 공고 수, 평균 별점(후기 3개 이상) 또는 후기 수. 누르면 03 브랜드 페이지.
export function BrandCardItem({ brand }: Props) {
  const t = useTranslations('brandList.card');
  const tIndustry = useTranslations('onboarding.industries');
  const locale = useLocale();
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });

  return (
    <Link
      href={`/brands/${brand.slug}`}
      className="flex h-full flex-col gap-4 rounded-card border border-neutral-200 bg-neutral-0 p-5 transition-colors hover:border-neutral-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <div className="flex items-center gap-4">
        <Avatar name={brand.name} src={brand.logoUrl} shape="square" size="lg" />
        <div className="flex min-w-0 flex-col gap-1">
          <span className="truncate text-base font-semibold text-neutral-900">{brand.name}</span>
          {brand.isVerified && <OrgVerifiedBadge domain={null} />}
        </div>
      </div>
      <p className="text-sm text-neutral-600">
        {[
          tIndustry(brand.industry as 'beauty'),
          orgCountryLabel(regionNames, brand.country, brand.countryText),
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      <div className="mt-auto flex items-center justify-between gap-2 text-sm">
        <span className="font-semibold text-neutral-900 tabular-nums">
          {t('openJobs', { count: brand.openJobCount })}
        </span>
        {REVIEWS_ENABLED && (
          <span className="flex items-center gap-1 text-neutral-600 tabular-nums">
            {brand.average !== null && (
              <>
                <Star aria-hidden size={14} strokeWidth={1.5} className="fill-current" />
                {brand.average} ·{' '}
              </>
            )}
            {brand.reviewCount > 0 ? t('reviews', { count: brand.reviewCount }) : t('noReviews')}
          </span>
        )}
      </div>
    </Link>
  );
}
