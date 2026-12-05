import { getTranslations } from 'next-intl/server';

import type { JobDetail } from '@/entities/job';
import { Card } from '@/shared/ui';

interface Props {
  job: JobDetail;
}

// 지원서 질문 제목만 미리 보여준다. 자동 불합격 조건은 크리에이터에게 보이지 않는다 (API 3-5).
export async function JobQuestionsCard({ job }: Props) {
  const t = await getTranslations('jobDetail');
  if (job.questions.length === 0) return null;

  return (
    <Card as="section" className="flex flex-col gap-2 p-5 md:p-8">
      <h2 className="text-lg font-semibold text-neutral-900">
        {t('questions', { count: job.questions.length })}
      </h2>
      <p className="text-neutral-600">{job.questions.join(' · ')}</p>
    </Card>
  );
}
