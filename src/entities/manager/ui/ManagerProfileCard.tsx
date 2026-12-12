import { useLocale, useTranslations } from 'next-intl';

import { useLanguageLabel } from '@/shared/i18n';
import { Avatar, Card, Tag } from '@/shared/ui';

import type { ManagerProfile } from '../model/types';

interface Props {
  manager: ManagerProfile;
  /** 카드 맨 아래 (예: 본인에게만 보이는 "프로필 편집") */
  footer?: React.ReactNode;
}

// 매니저·에이전시 프로필 요약. 이름 옆에는 인증 배지를 붙이지 않는다 — 인증은 브랜드 단위다 (policy/brand-verification).
export function ManagerProfileCard({ manager, footer }: Props) {
  const t = useTranslations('manager');
  const locale = useLocale();
  const languageLabel = useLanguageLabel();
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
  const typeLabel =
    manager.type === 'agency'
      ? t('type.agency')
      : manager.agencyName
        ? t('type.individualWithAgency')
        : t('type.individual');

  return (
    <Card as="aside" aria-label={t('label')} className="flex flex-col gap-5 p-6">
      <div className="flex flex-col gap-3">
        <Avatar name={manager.name} src={manager.avatarUrl} size="xl" />
        <div className="flex flex-col gap-0.5">
          <h1 className="text-xl font-semibold text-neutral-900">{manager.name}</h1>
          {manager.agencyName && <p className="text-sm text-neutral-600">{manager.agencyName}</p>}
        </div>
      </div>

      <dl className="flex flex-col gap-4 text-sm">
        <div className="flex flex-col gap-1">
          <dt className="text-neutral-500">{t('typeLabel')}</dt>
          <dd className="text-neutral-900">{typeLabel}</dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-neutral-500">{t('regionLanguage')}</dt>
          <dd className="text-neutral-900">
            {[
              manager.countries.map((code) => regionNames.of(code) ?? code).join(', '),
              manager.languages.map((code) => languageLabel(code)).join(', '),
            ].join(' · ')}
          </dd>
        </div>
        {manager.specialties.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <dt className="text-neutral-500">{t('specialties')}</dt>
            <dd>
              <ul className="flex flex-wrap gap-1.5">
                {manager.specialties.map((specialty) => (
                  <li key={specialty}>
                    <Tag>{t(`specialty.${specialty}`)}</Tag>
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        )}
      </dl>
      {footer}
    </Card>
  );
}
