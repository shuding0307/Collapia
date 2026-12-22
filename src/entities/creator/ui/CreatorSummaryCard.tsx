import { useLocale, useTranslations } from 'next-intl';

import { CREATOR_RATE_ENABLED } from '@/shared/config/features';
import { useLanguageLabel } from '@/shared/i18n';
import { formatMoney } from '@/shared/lib';
import { Avatar } from '@/shared/ui';

import type { CreatorSummary } from '../model/types';

interface Props {
  creator: CreatorSummary;
  /** 카드 오른쪽 (예: "자동 첨부" 배지) */
  trailing?: React.ReactNode;
}

// 크리에이터 한 줄 요약: 활동명, 국가·언어, 얼굴 노출, 희망 단가.
export function CreatorSummaryCard({ creator, trailing }: Props) {
  const t = useTranslations('creator');
  const locale = useLocale();
  const languageLabel = useLanguageLabel();
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
  const parts = [
    regionNames.of(creator.country) ?? creator.country,
    creator.languages.map((code) => languageLabel(code)).join(', '),
    t(`face.${creator.faceVisibility}`),
    ...(CREATOR_RATE_ENABLED && creator.rate
      ? [t('rate', { amount: formatMoney(creator.rate.amount, creator.rate.currency, locale) })]
      : []),
  ];

  return (
    <div className="flex items-center gap-3 rounded-control border border-neutral-200 p-3 md:p-4">
      <Avatar name={creator.name} size="lg" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="font-semibold text-neutral-900">{creator.name}</p>
        <p className="text-sm break-keep text-neutral-600">{parts.join(' · ')}</p>
      </div>
      {trailing}
    </div>
  );
}
