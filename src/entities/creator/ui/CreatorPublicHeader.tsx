import { useLocale, useTranslations } from 'next-intl';

import { CREATOR_RATE_ENABLED } from '@/shared/config/features';
import { useLanguageLabel } from '@/shared/i18n';
import { formatMoney } from '@/shared/lib';
import { Avatar, Card, Tag } from '@/shared/ui';

import type { CreatorProfile } from '../model/types';

interface Props {
  profile: CreatorProfile;
  /** 희망 단가는 프로필 전체를 볼 수 있는 사람에게만 보인다 */
  showRate: boolean;
}

// 06-1 맨 위 카드: 사진, 활동명, 한 줄 소개, 국가·언어·얼굴 노출, 카테고리 (기본 정보라서 누구에게나 보인다).
export function CreatorPublicHeader({ profile, showRate }: Props) {
  const t = useTranslations('creator.card');
  const tCategory = useTranslations('editProfile.categories');
  const tFace = useTranslations('creator.face');
  const locale = useLocale();
  const languageLabel = useLanguageLabel();
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
  const meta = [
    regionNames.of(profile.country) ?? profile.country,
    profile.languages.map((code) => languageLabel(code)).join(', '),
    tFace(profile.faceVisibility),
  ].join(' · ');

  return (
    <Card as="section" className="flex flex-col gap-5 p-5 md:flex-row md:items-start md:p-6">
      <Avatar name={profile.displayName} src={profile.avatarUrl} size="xl" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <h1 className="text-2xl font-semibold text-neutral-900">{profile.displayName}</h1>
        {profile.headline && <p className="text-base text-neutral-900">{profile.headline}</p>}
        <p className="text-sm text-neutral-600">{meta}</p>
        {profile.categories.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label={t('categories')}>
            {profile.categories.map((category) => (
              <li key={category}>
                <Tag>{tCategory(category)}</Tag>
              </li>
            ))}
          </ul>
        )}
      </div>
      {CREATOR_RATE_ENABLED && showRate && profile.rate && (
        <div className="flex flex-col gap-0.5 md:items-end">
          <span className="text-xs text-neutral-500">{t('rate')}</span>
          <span className="text-xl font-semibold text-neutral-900 tabular-nums">
            {t('rateValue', {
              amount: formatMoney(profile.rate.amount, profile.rate.currency, locale),
            })}
          </span>
        </div>
      )}
    </Card>
  );
}
