import type { QuestionDraft } from './draft';

export type QuestionPresetKey = 'canvas' | 'device';
export const QUESTION_PRESET_KEYS: QuestionPresetKey[] = ['canvas', 'device'];

export interface QuestionPresetTexts {
  canvasAccount: string;
  canvasDaily: string;
  deviceLabel: string;
  deviceIphone: string;
  deviceGalaxy: string;
}

function question(
  partial: Partial<QuestionDraft> & Pick<QuestionDraft, 'kind' | 'label'>,
): QuestionDraft {
  return {
    id: `new-${crypto.randomUUID()}`,
    required: false,
    knockoutOnNo: false,
    minValue: '',
    options: [],
    allowMultiple: false,
    ...partial,
  };
}

// 질문 템플릿 (API 3-5 listQuestionPresets 의 목업). 질문 글은 브랜드가 고칠 수 있는 기본값이라 화면 언어로 채운다.
export function buildPresetQuestions(
  key: QuestionPresetKey,
  texts: QuestionPresetTexts,
): QuestionDraft[] {
  if (key === 'canvas') {
    return [
      question({ kind: 'yes_no', label: texts.canvasAccount, required: true }),
      question({ kind: 'number', label: texts.canvasDaily, required: true }),
    ];
  }
  return [
    question({
      kind: 'choice',
      label: texts.deviceLabel,
      options: [texts.deviceIphone, texts.deviceGalaxy],
      allowMultiple: true,
    }),
  ];
}
