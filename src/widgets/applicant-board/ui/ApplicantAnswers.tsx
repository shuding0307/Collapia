'use client';

import { useLocale } from 'next-intl';
import { useState } from 'react';

import type { Applicant } from '@/entities/applicant';
import { TranslateAnswersButton } from '@/features/translate-applicant-answers';

interface Props {
  applicationId: string;
  answers: Applicant['answers'];
}

// 추가 질문 답변. 자유 입력 답변이 보는 사람 언어와 다르면 "번역 보기"가 나온다 (질문 제목은 회사가 쓴 것이라 그대로).
export function ApplicantAnswers({ applicationId, answers }: Props) {
  const locale = useLocale();
  const [translations, setTranslations] = useState<Record<number, string> | null>(null);
  const canTranslate = answers.some((item) => item.lang && item.lang !== locale);

  return (
    <div className="flex flex-col gap-3">
      {canTranslate && (
        <TranslateAnswersButton
          applicationId={applicationId}
          isTranslated={translations !== null}
          onTranslated={setTranslations}
        />
      )}
      <dl className="flex flex-col gap-3">
        {answers.map((item, index) => {
          const translated = translations?.[index];
          return (
            <div key={item.question} className="flex flex-col gap-0.5">
              <dt className="text-xs text-neutral-500">{item.question}</dt>
              <dd
                lang={translated ? locale : item.lang}
                className="text-sm whitespace-pre-line text-neutral-900"
              >
                {translated ?? item.answer}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
