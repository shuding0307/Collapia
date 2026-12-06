import { getLocale, getTranslations } from 'next-intl/server';

import { TranslatableText } from '@/features/translate-job-content';
import type { JobDetail } from '@/entities/job';
import { Card } from '@/shared/ui';

interface Props {
  job: JobDetail;
}

// 지원서 질문 제목만 미리 보여준다. 위쪽 "번역 보기" 를 누르면 질문 제목도 함께 번역된다. 자동 불합격 조건은 크리에이터에게 보이지 않는다 (API 3-5).
export async function JobQuestionsCard({ job }: Props) {
  const [t, locale] = await Promise.all([getTranslations('jobDetail'), getLocale()]);
  const translatedLang = locale === 'ko' ? 'ko' : 'en';
  if (job.questions.length === 0) return null;

  return (
    <Card as="section" className="flex flex-col gap-3 p-5 md:p-8">
      <h2 className="text-lg font-semibold text-neutral-900">
        {t('questions', { count: job.questions.length })}
      </h2>
      <ul className="flex flex-col gap-1.5 text-neutral-600">
        {job.questions.map((question) => (
          <li key={question.id} className="flex gap-2.5">
            <span aria-hidden className="mt-2.5 size-1 shrink-0 rounded-full bg-neutral-400" />
            {job.translation?.questions[question.id] ? (
              <TranslatableText
                original={question.label}
                originalLang={job.contentLang}
                translated={job.translation.questions[question.id] ?? question.label}
                translatedLang={translatedLang}
              />
            ) : (
              question.label
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
