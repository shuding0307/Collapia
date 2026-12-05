import type { QuestionDraft, WarmupStepDraft } from './draft';

export type QuestionPresetKey = 'canvas' | 'device';
export const QUESTION_PRESET_KEYS: QuestionPresetKey[] = ['canvas', 'device'];

export interface QuestionPresetTexts {
  canvasAccount: string;
  canvasDaily: string;
  deviceLabel: string;
  deviceIphone: string;
  deviceGalaxy: string;
}

export interface WarmupTemplateTexts {
  profileTitle: string;
  profileDescription: string;
  watchTitle: string;
  watchDescription: string;
  firstTitle: string;
  firstDescription: string;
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

// 브랜드 기본 웜업 템플릿 (목업). 실제로는 브랜드 설정(05-1 근처)에서 저장한 단계를 불러온다.
export function buildDefaultWarmupSteps(texts: WarmupTemplateTexts): WarmupStepDraft[] {
  const step = (
    partial: Partial<WarmupStepDraft> & Pick<WarmupStepDraft, 'title'>,
  ): WarmupStepDraft => ({
    id: `new-${crypto.randomUUID()}`,
    description: '',
    platform: '',
    requireAccountLink: false,
    requirePhoto: false,
    requireNote: false,
    ...partial,
  });
  return [
    step({
      title: texts.profileTitle,
      description: texts.profileDescription,
      requireAccountLink: true,
      requirePhoto: true,
    }),
    step({
      title: texts.watchTitle,
      description: texts.watchDescription,
      platform: 'tiktok',
      requirePhoto: true,
    }),
    step({ title: texts.firstTitle, description: texts.firstDescription, requireNote: true }),
  ];
}
