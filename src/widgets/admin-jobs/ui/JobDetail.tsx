import { useTranslations } from 'next-intl';

import { type AdminJob, type AdminJobLang, type AdminJobLangVersion } from '@/entities/admin';
import { JobReviewPanel, type JobReviewResult } from '@/features/review-job';
import { JobTranslationPanel } from '@/features/add-job-translation';
import { Link } from '@/shared/i18n';

interface Props {
  job: AdminJob;
  payText: string;
  onReviewed: (result: JobReviewResult) => void;
  onTranslationSaved: (lang: AdminJobLang, version: AdminJobLangVersion | null) => void;
}

// 상세: 브랜드 · 등록자 · 보수 · 자동 감지 결과 · 브리프 미리보기 · 공고 글 언어(운영팀 번역) · 처리 패널.
export function JobDetail({ job, payText, onReviewed, onTranslationSaved }: Props) {
  const t = useTranslations('adminJobs.detail');
  const tFlag = useTranslations('adminJobs.flags');
  const tRole = useTranslations('adminJobs.roles');

  const flagText = job.reviewFlags
    .map((flag) =>
      flag === 'reported' ? tFlag('reported', { count: job.reportCount }) : tFlag(flag),
    )
    .join(' · ');

  const rows: Array<[string, string]> = [
    [t('brand'), job.brandVerified ? `${job.brandName} (${t('verified')})` : job.brandName],
    [t('registrant'), `${job.registrant.name} · ${tRole(job.registrant.role)}`],
    [t('pay'), payText],
    ...(flagText ? ([[t('detected'), flagText]] as Array<[string, string]>) : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-lg font-semibold text-neutral-900">{job.title}</h2>
      <dl className="flex flex-col">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-baseline justify-between gap-4 border-b border-neutral-200 py-3 text-sm"
          >
            <dt className="shrink-0 text-neutral-600">{label}</dt>
            <dd className="text-right font-medium text-neutral-900">{value}</dd>
          </div>
        ))}
      </dl>

      {job.briefPreview && (
        <section aria-labelledby="job-brief" className="flex flex-col gap-2">
          <h3 id="job-brief" className="text-sm font-medium text-neutral-900">
            {t('brief')}
          </h3>
          <p className="rounded-control border border-neutral-200 p-3 text-sm leading-relaxed text-neutral-700">
            {job.briefPreview}
          </p>
        </section>
      )}

      <JobTranslationPanel job={job} onSaved={onTranslationSaved} />

      <JobReviewPanel job={job} onReviewed={onReviewed} />

      {job.href && (
        <Link
          href={job.href}
          className="w-fit text-sm text-neutral-900 underline underline-offset-4"
        >
          {t('openPage')}
        </Link>
      )}
    </div>
  );
}
