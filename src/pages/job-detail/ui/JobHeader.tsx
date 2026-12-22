import { BadgeCheck } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';

import { ReportButton } from '@/features/report-content';
import {
  AdminTranslatedText,
  ShowOriginalButton,
  TranslatableText,
  TranslateToggleButton,
} from '@/features/translate-job-content';
import { JobConditionGrid, type JobDetail } from '@/entities/job';
import { formatMoney } from '@/shared/lib';
import { Link, toLanguageLabel } from '@/shared/i18n';
import { Avatar, Badge, Notice, Tag } from '@/shared/ui';

interface Props {
  job: JobDetail;
}

// 제목 · 브랜드 · 담당 매니저 · 인증 배지, 그 아래 PC 는 조건표, 모바일은 요약 칩 (09, M3).
export async function JobHeader({ job }: Props) {
  const [t, tJob, tLanguage, locale] = await Promise.all([
    getTranslations('jobDetail'),
    getTranslations('job'),
    getTranslations('languageNames'),
    getLocale(),
  ]);
  const hasTranslation = job.translation !== null && locale !== job.contentLang;
  const translatedLang = locale === 'ko' ? 'ko' : 'en';
  const chips = [
    `${tJob(`payType.${job.payType}`)} ${formatMoney(job.payAmount, job.currency, locale)}`,
    tJob('videoLength', { seconds: job.videoLengthSec }),
    ...job.platforms.map((platform) => tJob(`platform.${platform}`)),
    ...job.otherPlatforms,
    ...(job.faceRequirement ? [tJob(`face.${job.faceRequirement}`)] : []),
    ...(job.sampleRequired ? [tJob('sampleRequiredLong')] : []),
    ...job.languages.map(toLanguageLabel((code) => tLanguage(code))),
  ];

  return (
    <section
      aria-labelledby="job-title"
      className="flex flex-col gap-4 md:rounded-card md:border md:border-neutral-200 md:bg-neutral-0 md:p-8"
    >
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 md:gap-x-5 md:gap-y-1.5">
        <Avatar
          name={job.org.name}
          src={job.photoUrl}
          shape="square"
          size="lg"
          className="row-start-1 md:row-span-2"
        />
        <p className="col-start-2 row-start-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-neutral-600 md:row-start-2">
          <Link
            href={`/brands/${job.org.slug}`}
            className="font-medium text-neutral-900 underline-offset-2 hover:underline"
          >
            {job.org.name}
          </Link>
          {job.org.isVerified && (
            <Badge icon={<BadgeCheck aria-hidden size={12} strokeWidth={1.5} />}>
              {tJob('verified')}
            </Badge>
          )}
          {job.managerName && job.managerId && (
            <span>
              · {t('managerLabel')}{' '}
              <Link
                href={`/managers/${job.managerId}`}
                className="text-neutral-900 underline-offset-2 hover:underline"
              >
                {job.managerName}
              </Link>
            </span>
          )}
        </p>
        <h1
          id="job-title"
          className="col-span-2 row-start-2 text-xl font-semibold text-neutral-900 md:col-span-1 md:col-start-2 md:row-start-1 md:text-2xl"
        >
          {job.adminOriginal ? (
            <AdminTranslatedText
              translated={job.title}
              translatedLang={job.contentLang}
              original={job.adminOriginal.title}
              originalLang={job.adminOriginal.lang}
            />
          ) : job.translation ? (
            <TranslatableText
              original={job.title}
              originalLang={job.contentLang}
              translated={job.translation.title}
              translatedLang={translatedLang}
            />
          ) : (
            job.title
          )}
        </h1>
      </div>

      {(hasTranslation || job.adminOriginal || job.status !== 'open') && (
        <div className="flex flex-wrap items-center gap-2">
          {job.status !== 'open' && <Badge>{t(`status.${job.status}`)}</Badge>}
          {hasTranslation && <TranslateToggleButton />}
          {job.adminOriginal && <ShowOriginalButton />}
        </div>
      )}

      {!job.org.isVerified && (
        <Notice tone="warning">
          {t.rich('unverifiedNotice', {
            report: (chunks) => (
              <ReportButton
                target={{ type: 'job', id: job.id }}
                className="text-neutral-900 underline underline-offset-2"
              >
                {chunks}
              </ReportButton>
            ),
          })}
        </Notice>
      )}

      <ul className="flex flex-wrap gap-1.5 md:hidden">
        {chips.map((chip, index) => (
          <li key={`${chip}-${index}`}>
            <Tag className="h-7 px-2.5 text-sm">{chip}</Tag>
          </li>
        ))}
      </ul>
      <JobConditionGrid job={job} />
    </section>
  );
}
