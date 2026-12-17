import { useLocale, useTranslations } from 'next-intl';

import { useLanguageLabel } from '@/shared/i18n';
import { formatMoney } from '@/shared/lib';

import { formatDeadlineDate, formatLanguageAndCountry } from '../lib/jobFacts';
import type { JobDetail } from '../model/types';

interface Props {
  job: JobDetail;
}

function useConditionValues(job: JobDetail) {
  const t = useTranslations('jobDetail.conditions');
  const tJob = useTranslations('job');
  const locale = useLocale();
  const languageLabel = useLanguageLabel();

  return {
    pay: `${tJob(`payType.${job.payType}`)} ${formatMoney(job.payAmount, job.currency, locale)} (${job.currency})`,
    headcount: t('headcountValue', { count: job.headcount }),
    headcountSelected: t('headcountSelected', {
      count: job.headcount,
      selected: job.selectedCount,
    }),
    deadline: job.deadline ? formatDeadlineDate(job.deadline, locale) : tJob('deadline.rolling'),
    platform: [...job.platforms.map((p) => tJob(`platform.${p}`)), ...job.otherPlatforms].join(
      ', ',
    ),
    video: job.videosPerCreatorText
      ? t('videoSpecText', { seconds: job.videoLengthSec, videos: job.videosPerCreatorText })
      : t('videoSpec', { seconds: job.videoLengthSec, count: job.videosPerCreator }),
    videosPerCreator:
      job.videosPerCreatorText || t('videosPerCreatorValue', { count: job.videosPerCreator }),
    face: t(`faceValue.${job.faceRequirement ?? 'any'}`),
    languageCountry: formatLanguageAndCountry(
      job.languages,
      job.countries,
      locale,
      languageLabel,
      (language, country) => t('languageCountry', { language, country }),
    ),
    shipping: job.productShipping ? t('yes') : t('no'),
    usageRights:
      job.usageRights === 'custom'
        ? (job.usageRightsText ?? '')
        : tJob(`usageRights.${job.usageRights}`),
  };
}

// PC: 조건 9칸 (보수 · 모집 · 마감 · 플랫폼 · 영상 · 얼굴 · 언어 · 배송 · 사용 권한).
export function JobConditionGrid({ job }: Props) {
  const t = useTranslations('jobDetail.conditions');
  const values = useConditionValues(job);
  const cells: [string, string][] = [
    [t('pay'), values.pay],
    [t('headcount'), values.headcount],
    [t('deadline'), values.deadline],
    [t('platform'), values.platform],
    [t('video'), values.video],
    [t('face'), values.face],
    [t('languageCountryLabel'), values.languageCountry],
    [t('shipping'), values.shipping],
    [t('usageRights'), values.usageRights],
  ];

  return (
    <dl className="hidden grid-cols-3 overflow-hidden rounded-card border border-neutral-200 md:grid">
      {cells.map(([label, value], index) => (
        <div
          key={label}
          className={`flex flex-col gap-1 border-neutral-200 p-4 ${index % 3 !== 2 ? 'border-r' : ''} ${index >= 3 ? 'border-t' : ''}`}
        >
          <dt className="text-sm text-neutral-500">{label}</dt>
          <dd className="font-medium text-neutral-900 tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// 모바일: 칩에 없는 항목만 목록으로 (모집 · 마감 · 1인당 영상 · 사용 권한 · 배송).
export function JobSummaryList({ job }: Props) {
  const t = useTranslations('jobDetail.conditions');
  const values = useConditionValues(job);
  const rows: [string, string][] = [
    [t('headcountShort'), values.headcountSelected],
    [t('deadline'), values.deadline],
    [t('videosPerCreator'), values.videosPerCreator],
    [t('usageRights'), values.usageRights],
    [t('shippingShort'), values.shipping],
  ];

  return (
    <dl className="flex flex-col gap-2.5 rounded-card border border-neutral-200 bg-neutral-0 p-4 text-sm md:hidden">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-neutral-500">{label}</dt>
          <dd className="text-right text-neutral-900 tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
