import { useLocale, useTranslations } from 'next-intl';

import { Avatar, Card } from '@/shared/ui';

import { orgCountryLabel } from '../lib/countryLabel';
import type { OrgProfile } from '../model/types';

import { OrgVerifiedBadge } from './OrgVerifiedBadge';

interface Props {
  org: OrgProfile;
  /** 진행 중인 공고 수 (공고 쪽에서 센 값) */
  openJobCount: number;
  /** 오른쪽 위 버튼 자리 (보는 사람에 따라 달라진다) */
  actions?: React.ReactNode;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-control border border-neutral-200 p-4">
      <dt className="text-sm text-neutral-500">{label}</dt>
      <dd className="text-xl font-semibold text-neutral-900 tabular-nums">{value}</dd>
    </div>
  );
}

// 03 브랜드 페이지 맨 위: 커버, 로고, 이름, 인증 배지, 업종·국가·웹사이트, 소개, 요약 수치 4개.
export function OrgProfileHeader({ org, openJobCount, actions }: Props) {
  const t = useTranslations('org');
  const locale = useLocale();
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
  const joined = new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${org.stats.joinedMonth}-01T00:00:00Z`));
  const meta = [org.industry, orgCountryLabel(regionNames, org.country, org.countryText)].filter(
    Boolean,
  );

  return (
    <header className="flex flex-col">
      <div aria-hidden className="h-32 bg-neutral-100 md:h-48" />
      <Card className="-mt-10 flex flex-col gap-5 p-5 md:-mt-12 md:p-8">
        <div className="flex flex-wrap items-end gap-x-5 gap-y-4">
          <Avatar
            name={org.name}
            src={org.logoUrl}
            shape="square"
            size="xl"
            className="-mt-14 border-4 border-neutral-0 md:-mt-16 md:size-24 md:text-3xl"
          />
          <div className="flex min-w-48 flex-1 basis-48 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h1 className="text-2xl font-semibold text-neutral-900">{org.name}</h1>
              {org.verification.isVerified && <OrgVerifiedBadge domain={org.verification.domain} />}
            </div>
            <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-neutral-600">
              {meta.join(' · ')}
              {org.website && (
                <>
                  <span aria-hidden>·</span>
                  <a
                    href={org.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline-offset-2 hover:underline"
                  >
                    {org.website.replace(/^https?:\/\//, '')}
                  </a>
                </>
              )}
            </p>
          </div>
          {actions && <div className="flex w-full flex-wrap gap-2 md:w-auto">{actions}</div>}
        </div>

        <p className="max-w-3xl leading-relaxed text-neutral-700">{org.description}</p>

        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label={t('stats.openJobs')} value={String(openJobCount)} />
          <Stat
            label={t('stats.totalSelected')}
            value={t('stats.people', { count: org.stats.totalSelected })}
          />
          <Stat
            label={t('stats.avgResponse')}
            value={
              org.stats.avgResponseDays === null
                ? t('stats.notYet')
                : t('stats.days', { days: org.stats.avgResponseDays })
            }
          />
          <Stat label={t('stats.joined')} value={joined} />
        </dl>
      </Card>
    </header>
  );
}
