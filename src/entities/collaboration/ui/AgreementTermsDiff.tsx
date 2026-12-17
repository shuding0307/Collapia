import { useLocale, useTranslations } from 'next-intl';

import { formatMoney } from '@/shared/lib';

import { diffTerms, type ChangeableTerm } from '../lib/agreementChange';
import type { AgreementTerms } from '../model/types';

interface Props {
  before: AgreementTerms;
  after: AgreementTerms;
}

// 변경안이 바꾸는 조건만 "이전 → 변경안"으로 보여준다.
export function AgreementTermsDiff({ before, after }: Props) {
  const t = useTranslations('agreementTerms.terms');
  const tJob = useTranslations('job');
  const locale = useLocale();

  function valueOf(term: ChangeableTerm, terms: AgreementTerms) {
    switch (term) {
      case 'pay':
        return `${tJob(`payType.${terms.payType}`)} ${formatMoney(terms.payAmount, terms.currency, locale)}`;
      case 'videos':
        return terms.videoCount !== null
          ? t('videosValue', { count: terms.videoCount })
          : (terms.videoCountText ?? '');
      case 'length':
        return tJob('videoLength', { seconds: terms.maxLengthSec });
      case 'usage':
        return terms.usageRights === 'custom'
          ? (terms.usageRightsText ?? '')
          : tJob(`usageRights.${terms.usageRights}`);
      case 'shipping':
        return terms.productShipping ? t('shippingYes') : t('shippingNo');
      case 'additional':
        return terms.additional ?? t('noAdditional');
    }
  }

  const labelOf: Record<ChangeableTerm, string> = {
    pay: t('pay'),
    videos: t('videos'),
    length: t('length'),
    usage: t('usage'),
    shipping: t('shipping'),
    additional: t('additional'),
  };

  return (
    <dl className="flex flex-col divide-y divide-neutral-200 text-sm">
      {diffTerms(before, after).map((term) => (
        <div
          key={term}
          className="flex flex-col gap-1 py-2 first:pt-0 last:pb-0 md:flex-row md:gap-4"
        >
          <dt className="shrink-0 text-neutral-500 md:w-28">{labelOf[term]}</dt>
          <dd className="text-neutral-900">
            <span className="text-neutral-500 line-through">{valueOf(term, before)}</span>
            <span className="px-1.5 text-neutral-400">→</span>
            <span className="font-medium whitespace-pre-wrap">{valueOf(term, after)}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
