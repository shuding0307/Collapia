import { useLocale, useTranslations } from 'next-intl';

import { CREATOR_RATE_ENABLED } from '@/shared/config/features';
import { useLanguageLabel } from '@/shared/i18n';
import { formatMoney } from '@/shared/lib';
import { Avatar, Card, Tag } from '@/shared/ui';

import { toSocialHandle } from '@/shared/lib';
import type { CreatorProfile } from '../model/types';

interface Props {
  profile: CreatorProfile;
  /** 카드 맨 아래 (예: "내 프로필 보기" 버튼) */
  footer?: React.ReactNode;
}

// 프로필 요약 카드 (02 왼쪽): 사진, 활동명, 한 줄 소개, 국가·언어·얼굴 노출·희망 단가, 카테고리, SNS 계정. 조회수는 보여주지 않는다.
export function CreatorProfileCard({ profile, footer }: Props) {
  const t = useTranslations('creator.card');
  const tCategory = useTranslations('editProfile.categories');
  const tFace = useTranslations('creator.face');
  const tPlatform = useTranslations('job.platform');
  const locale = useLocale();
  const languageLabel = useLanguageLabel();
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });

  const rows: [string, string][] = [
    [t('country'), regionNames.of(profile.country) ?? profile.country],
    [t('languages'), profile.languages.map((code) => languageLabel(code)).join(', ')],
    [t('face'), tFace(profile.faceVisibility)],
    ...(CREATOR_RATE_ENABLED && profile.rate
      ? ([
          [
            t('rate'),
            t('rateValue', {
              amount: formatMoney(profile.rate.amount, profile.rate.currency, locale),
            }),
          ],
        ] as [string, string][])
      : []),
  ];

  return (
    <Card as="aside" aria-label={t('label')} className="flex flex-col gap-5 p-6">
      <div className="flex flex-col gap-3">
        <Avatar name={profile.displayName} src={profile.avatarUrl} size="xl" />
        <div className="flex flex-col gap-0.5">
          <p className="text-xl font-semibold text-neutral-900">{profile.displayName}</p>
          {profile.headline && <p className="text-sm text-neutral-600">{profile.headline}</p>}
        </div>
        {profile.bio && <p className="text-sm leading-relaxed text-neutral-700">{profile.bio}</p>}
      </div>

      <dl className="flex flex-col divide-y divide-neutral-200 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2.5">
            <dt className="text-neutral-500">{label}</dt>
            <dd className="text-right text-neutral-900">{value}</dd>
          </div>
        ))}
      </dl>

      {profile.categories.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label={t('categories')}>
          {profile.categories.map((category) => (
            <li key={category}>
              <Tag>{tCategory(category)}</Tag>
            </li>
          ))}
        </ul>
      )}

      {profile.socialAccounts.length > 0 && (
        <div className="flex flex-col gap-1.5 text-sm">
          <p className="font-medium text-neutral-900">{t('sns')}</p>
          <ul className="flex flex-col gap-1">
            {profile.socialAccounts.map((account) => (
              <li key={account.id} className="text-neutral-600">
                {tPlatform(account.platform)} ·{' '}
                <a
                  href={account.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-neutral-900 underline-offset-2 hover:underline"
                >
                  {toSocialHandle(account.url)}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      {footer}
    </Card>
  );
}
