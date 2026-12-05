import { BadgeCheck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { Link } from '@/shared/i18n';
import { cn, formatMoney } from '@/shared/lib';
import { Avatar, Badge, Tag } from '@/shared/ui';

import type { JobSummary } from '../model/types';

interface Props {
  job: JobSummary;
  /** 좁은 칸(미리보기 등)에서 화면 크기와 상관없이 모바일 배치로 그린다 */
  isCompact?: boolean;
}

function getLanguageName(code: string, locale: string) {
  return new Intl.DisplayNames(locale, { type: 'language' }).of(code) ?? code;
}

// 공고 목록 카드 (08). 서버·클라이언트 어디서든 쓸 수 있게 useTranslations 를 쓴다.
// 제목 링크가 카드 전체를 덮어 카드 어디를 눌러도 상세로 간다.
export function JobCard({ job, isCompact = false }: Props) {
  const t = useTranslations('job');
  const locale = useLocale();
  const pay = `${t(`payType.${job.payType}`)} ${formatMoney(job.payAmount, job.currency, locale)}`;

  const deadline =
    job.daysLeft === null
      ? t('deadline.rolling')
      : job.daysLeft === 0
        ? t('deadline.today')
        : t('deadline.daysLeft', { days: job.daysLeft });

  const tags = [
    t(`type.${job.jobType}`),
    ...job.platforms.map((platform) => t(`platform.${platform}`)),
    ...job.otherPlatforms,
    t(`face.${job.faceRequirement}`),
    ...job.languages.map((code) => getLanguageName(code, locale)),
    t('videoLength', { seconds: job.videoLengthSec }),
    ...(job.sampleRequired ? [t('sampleRequired')] : []),
    ...(job.productShipping ? [t('productShipping')] : []),
  ];

  return (
    <article
      className={cn(
        'relative flex gap-4 rounded-card border border-neutral-200 bg-neutral-0 p-4 transition-colors focus-within:border-neutral-300 hover:border-neutral-300',
        !isCompact && 'md:p-5',
      )}
    >
      <Avatar
        name={job.org.name}
        shape="square"
        size="lg"
        className={cn('hidden', !isCompact && 'md:inline-flex')}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-base font-semibold text-neutral-900">
            <Link
              href={`/jobs/${job.id}`}
              className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none"
            >
              {job.title}
            </Link>
          </h3>
          <p
            className={cn(
              'hidden shrink-0 text-base font-semibold text-neutral-900 tabular-nums',
              !isCompact && 'md:block',
            )}
          >
            {pay}
          </p>
        </div>

        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-neutral-600">
          <span>{job.org.name}</span>
          {job.managerName && <span>· {t('manager', { name: job.managerName })}</span>}
          <span aria-hidden>·</span>
          {job.org.isVerified ? (
            <Badge icon={<BadgeCheck aria-hidden size={12} strokeWidth={1.5} />}>
              {t('verified')}
            </Badge>
          ) : (
            <Badge className="border-dashed">{t('unverified')}</Badge>
          )}
        </p>

        <ul className="flex flex-wrap gap-1.5">
          <li className={cn(!isCompact && 'md:hidden')}>
            <Tag className="font-medium text-neutral-900 tabular-nums">{pay}</Tag>
          </li>
          {tags.map((tag, index) => (
            <li key={`${tag}-${index}`}>
              <Tag>{tag}</Tag>
            </li>
          ))}
        </ul>

        <p className="text-sm text-neutral-500 tabular-nums">
          {t('meta', { headcount: job.headcount, applicants: job.applicantCount })}
          <span aria-hidden> · </span>
          {deadline}
        </p>
      </div>
    </article>
  );
}
