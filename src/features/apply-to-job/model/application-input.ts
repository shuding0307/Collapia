import { z } from 'zod';

import { isDriveLink } from '@/shared/lib';
import type { JobQuestion } from '@/entities/job';

export const MAX_PORTFOLIO_ITEMS = 3;
// 한도 숫자는 정책 문서에 아직 없다. 확정되면 policy/jobs-and-applications 로 옮긴다.
export const MAX_MESSAGE_LENGTH = 1000;

export interface ApplicationInput {
  portfolioIds: string[];
  sampleUrl: string;
  /** 질문 id → 고른·적은 값 (여러 개 선택은 여러 값) */
  answers: Record<string, string[]>;
  message: string;
}

export type ApplicationErrorCode =
  | 'sampleRequired'
  | 'sampleInvalid'
  | 'portfolioLimit'
  | 'answerRequired'
  | 'answerInvalid'
  | 'messageTooLong';

export const EMPTY_APPLICATION_INPUT: ApplicationInput = {
  portfolioIds: [],
  sampleUrl: '',
  answers: {},
  message: '',
};

export const ANSWER_FIELD_PREFIX = 'answer.';

const textField = z.string().trim();

// 폼 값을 읽는다. 알 수 없는 입력은 버리고 글자는 앞뒤 공백을 자른다 (외부 입력).
export function parseApplicationForm(
  formData: FormData,
  questions: JobQuestion[],
): ApplicationInput {
  const answers: Record<string, string[]> = {};
  for (const question of questions) {
    const values = formData
      .getAll(`${ANSWER_FIELD_PREFIX}${question.id}`)
      .flatMap((value) => (typeof value === 'string' ? [textField.parse(value)] : []))
      .filter((value) => value !== '');
    if (values.length > 0) answers[question.id] = values;
  }

  return {
    portfolioIds: formData
      .getAll('portfolio')
      .filter((value): value is string => typeof value === 'string'),
    sampleUrl: textField.parse(formData.get('sampleUrl') ?? ''),
    answers,
    message: textField.parse(formData.get('message') ?? ''),
  };
}

function validateAnswer(question: JobQuestion, values: string[]): ApplicationErrorCode | null {
  if (values.length === 0) return question.required ? 'answerRequired' : null;
  const first = values[0] ?? '';
  switch (question.kind) {
    case 'yes_no':
      return first === 'yes' || first === 'no' ? null : 'answerInvalid';
    case 'single_choice':
      return question.options?.includes(first) ? null : 'answerInvalid';
    case 'multi_choice':
      return values.every((value) => question.options?.includes(value)) ? null : 'answerInvalid';
    case 'number':
      return /^\d{1,6}$/.test(first) ? null : 'answerInvalid';
    case 'url':
      return z.url({ protocol: /^https$/ }).safeParse(first).success ? null : 'answerInvalid';
    default:
      return first.length <= MAX_MESSAGE_LENGTH ? null : 'answerInvalid';
  }
}

// 필드 이름 → 오류 코드. 비어 있으면 통과. 서버 액션에서 한 번 더 확인하는 기준이다 (API 3-6 apply_to_job).
export function validateApplication(
  job: { sampleRequired: boolean; questions: JobQuestion[] },
  input: ApplicationInput,
): Record<string, ApplicationErrorCode> {
  const errors: Record<string, ApplicationErrorCode> = {};

  if (job.sampleRequired && input.sampleUrl === '') errors.sampleUrl = 'sampleRequired';
  else if (input.sampleUrl !== '' && !isDriveLink(input.sampleUrl))
    errors.sampleUrl = 'sampleInvalid';

  if (input.portfolioIds.length > MAX_PORTFOLIO_ITEMS) errors.portfolio = 'portfolioLimit';
  if (input.message.length > MAX_MESSAGE_LENGTH) errors.message = 'messageTooLong';

  for (const question of job.questions) {
    const code = validateAnswer(question, input.answers[question.id] ?? []);
    if (code) errors[`${ANSWER_FIELD_PREFIX}${question.id}`] = code;
  }
  return errors;
}

// 질문 종류에 맞춰 폼 값을 DB 가 받는 값으로 바꾼다 (apply_to_job 의 p_answers). 선택형은 글자가 아니라 선택지 id 로 보낸다.
export interface RawQuestion {
  id: string;
  kind: string;
  options: { id: string; label: string }[] | null;
}

export function toRpcAnswers(questions: RawQuestion[], answers: Record<string, string[]>) {
  return questions.flatMap((question) => {
    const values = answers[question.id] ?? [];
    if (values.length === 0) return [];
    const optionId = (label: string) =>
      question.options?.find((option) => option.label === label)?.id ?? label;
    let value: string | number | boolean | string[];
    switch (question.kind) {
      case 'yes_no':
        value = values[0] === 'yes';
        break;
      case 'single_choice':
        value = optionId(values[0] ?? '');
        break;
      case 'multi_choice':
        value = values.map(optionId);
        break;
      case 'number':
        value = Number(values[0]);
        break;
      default:
        value = values[0] ?? '';
    }
    return [{ questionId: question.id, value }];
  });
}
