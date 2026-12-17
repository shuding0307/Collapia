import { useLocale, useTranslations } from 'next-intl';

import { formatMoney } from '@/shared/lib';
import { Notice } from '@/shared/ui';

import type { Agreement } from '../model/types';

interface Props {
  agreement: Agreement;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 py-2 first:pt-0 last:pb-0 md:flex-row md:gap-4">
      <dt className="shrink-0 text-sm text-neutral-500 md:w-28">{label}</dt>
      <dd className="text-sm text-neutral-900">{value}</dd>
    </div>
  );
}

// 협업 조건서: 당사자 고지, 브랜드 신원정보, 공고 값으로 자동 채워진 조건, 회사 추가 조건, 표준 조항 요약 (policy/collaboration-agreement).
// 크리에이터는 동의하기 전에, 회사는 협업 상세에서 다시 볼 수 있다.
export function AgreementTermsView({ agreement }: Props) {
  const t = useTranslations('agreementTerms');
  const tJob = useTranslations('job');
  const locale = useLocale();
  const { brandIdentity: identity, terms } = agreement;

  return (
    <div className="flex flex-col gap-5">
      <Notice>
        <p>{t('partyNotice')}</p>
        <p className="mt-1">{t('formalContractNotice')}</p>
      </Notice>

      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-neutral-900">{t('identity.title')}</h3>
        <dl className="flex flex-col divide-y divide-neutral-200">
          <Row label={t('identity.kind')} value={t(`identity.kinds.${identity.kind}`)} />
          <Row label={t('identity.name')} value={identity.name} />
          {identity.representative && (
            <Row label={t('identity.representative')} value={identity.representative} />
          )}
          {identity.address && <Row label={t('identity.address')} value={identity.address} />}
          <Row label={t('identity.phone')} value={identity.phone} />
          {identity.registrationNumber && (
            <Row label={t('identity.registrationNumber')} value={identity.registrationNumber} />
          )}
        </dl>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-neutral-900">{t('terms.title')}</h3>
        <dl className="flex flex-col divide-y divide-neutral-200">
          <Row
            label={t('terms.pay')}
            value={`${tJob(`payType.${terms.payType}`)} ${formatMoney(terms.payAmount, terms.currency, locale)}`}
          />
          <Row
            label={t('terms.videos')}
            value={
              // 숫자가 있으면 숫자 (변경안으로 바뀐 값), 공고에 글자로만 적었으면 그 글
              terms.videoCount !== null
                ? t('terms.videosValue', { count: terms.videoCount })
                : (terms.videoCountText ?? '')
            }
          />
          <Row
            label={t('terms.length')}
            value={tJob('videoLength', { seconds: terms.maxLengthSec })}
          />
          <Row
            label={t('terms.platforms')}
            value={terms.platforms.map((platform) => tJob(`platform.${platform}`)).join(', ')}
          />
          <Row
            label={t('terms.usage')}
            value={
              terms.usageRights === 'custom'
                ? (terms.usageRightsText ?? '')
                : tJob(`usageRights.${terms.usageRights}`)
            }
          />
          <Row
            label={t('terms.shipping')}
            value={terms.productShipping ? t('terms.shippingYes') : t('terms.shippingNo')}
          />
          <Row
            label={t('terms.additional')}
            value={
              terms.additional ? (
                <span className="whitespace-pre-wrap">{terms.additional}</span>
              ) : (
                t('terms.noAdditional')
              )
            }
          />
        </dl>
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-neutral-900">{t('standard.title')}</h3>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-neutral-700">
          {(['revisions', 'payment', 'rights', 'honest', 'dispute'] as const).map((key) => (
            <li key={key}>{t(`standard.items.${key}`)}</li>
          ))}
        </ul>
        <p className="text-xs text-neutral-500">{t('standard.note')}</p>
      </section>
    </div>
  );
}
