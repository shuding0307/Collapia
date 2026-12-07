'use client';

import { useTranslations } from 'next-intl';

import type { JobQuestion } from '@/entities/job';
import { Checkbox, Chip, FieldGroup, Input, Textarea } from '@/shared/ui';

import { useApplyForm } from '../model/ApplyFormContext';
import { ANSWER_FIELD_PREFIX } from '../model/application-input';

interface Props {
  question: JobQuestion;
  /** 화면에 붙는 번호 (1. 2. 3.) */
  number: number;
}

// 회사가 공고에 넣은 지원서 질문 하나. 종류(예/아니오, 선택, 숫자, 글)에 맞는 입력을 그린다.
export function ApplyQuestionField({ question, number }: Props) {
  const t = useTranslations('apply.questions');
  const { initial, fieldErrors } = useApplyForm();
  const name = `${ANSWER_FIELD_PREFIX}${question.id}`;
  const values = initial.answers[question.id] ?? [];
  const error = fieldErrors[name];
  const options = question.options ?? [];

  const hints = [
    question.required ? t('required') : t('optional'),
    ...(question.kind === 'number' ? [t('numberHint')] : []),
    ...(question.kind === 'multi_choice' ? [t('multiHint')] : []),
  ];
  const legend = (
    <>
      {number}. {question.label}{' '}
      <span className="font-normal text-neutral-500">({hints.join(' · ')})</span>
    </>
  );

  let input: React.ReactNode;
  switch (question.kind) {
    case 'yes_no':
      input = (
        <div className="flex gap-2">
          {(['yes', 'no'] as const).map((value) => (
            <Chip
              key={value}
              type="radio"
              name={name}
              value={value}
              defaultChecked={values[0] === value}
              label={t(value)}
            />
          ))}
        </div>
      );
      break;
    case 'single_choice':
      input = (
        <div className="flex flex-wrap gap-2">
          {options.map((option) => (
            <Chip
              key={option}
              type="radio"
              name={name}
              value={option}
              defaultChecked={values[0] === option}
              label={option}
            />
          ))}
        </div>
      );
      break;
    case 'multi_choice':
      input = (
        <div className="flex flex-col gap-2">
          {options.map((option) => (
            <Checkbox
              key={option}
              name={name}
              value={option}
              defaultChecked={values.includes(option)}
              label={option}
            />
          ))}
        </div>
      );
      break;
    case 'number':
      input = (
        <Input
          name={name}
          type="number"
          inputMode="numeric"
          min={0}
          defaultValue={values[0]}
          placeholder={t('numberPlaceholder')}
          className="w-40 tabular-nums"
        />
      );
      break;
    case 'long_text':
      input = <Textarea name={name} defaultValue={values[0]} rows={3} maxLength={1000} />;
      break;
    default:
      input = (
        <Input
          name={name}
          type={question.kind === 'url' ? 'url' : 'text'}
          defaultValue={values[0]}
          maxLength={300}
        />
      );
  }

  return (
    <FieldGroup legend={legend}>
      {input}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </FieldGroup>
  );
}
