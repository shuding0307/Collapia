'use client';

import { useTranslations } from 'next-intl';

import { useRouter } from '@/shared/i18n';
import { Select } from '@/shared/ui';

interface Props {
  currentJobId: string;
  jobs: { id: string; title: string; applicantCount: number }[];
}

// 공고 선택: 고르면 그 공고의 지원자 관리로 간다 (필터는 공고마다 새로 시작).
export function ApplicantJobSelect({ currentJobId, jobs }: Props) {
  const t = useTranslations('applicants');
  const router = useRouter();

  return (
    <Select
      aria-label={t('jobSelect')}
      value={currentJobId}
      className="md:w-72"
      onChange={(event) => router.push(`/studio/jobs/${event.target.value}/applicants`)}
    >
      {jobs.map((job) => (
        <option key={job.id} value={job.id}>
          {t('jobOption', { title: job.title, count: job.applicantCount })}
        </option>
      ))}
    </Select>
  );
}
