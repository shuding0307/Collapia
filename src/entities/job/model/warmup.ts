import type { JobPlatform } from './types';

// 웜업 단계 하나 (공고 07 의 웜업 단계, 브랜드 기본 웜업 템플릿이 같은 모양이다. ADR-0018)
export interface WarmupStepDraft {
  id: string;
  title: string;
  description: string;
  platform: '' | JobPlatform;
  requireAccountLink: boolean;
  requirePhoto: boolean;
  requireNote: boolean;
}

// 한 공고·템플릿에 웜업 단계 최대 10개, 제목 100자, 설명 500자 (policy/collaboration 웜업 요구사항, DB job_warmup_steps)
export const WARMUP_LIMITS = {
  stepsMax: 10,
  title: 100,
  description: 500,
} as const;

export function emptyWarmupStep(): WarmupStepDraft {
  return {
    id: `new-${crypto.randomUUID()}`,
    title: '',
    description: '',
    platform: '',
    requireAccountLink: false,
    requirePhoto: false,
    requireNote: false,
  };
}

export interface WarmupDefaultTexts {
  dailyUseTitle: string;
  dailyUseDescription: string;
  likeTitle: string;
  likeDescription: string;
  followTitle: string;
  followDescription: string;
  repostTitle: string;
  repostDescription: string;
}

// 기본 웜업 항목 4개 (policy/collaboration "기본 웜업 항목"): 하루 이용 시간 · 좋아요 · 팔로우 · 리포스트.
// 목표 수치는 설명 글에 적고 회사가 고친다 (2026-12-09). 인증은 화면 캡처 사진으로 받는다.
// 브랜드가 기본 템플릿을 저장하지 않았으면 이 4개를 불러온다. 글은 화면 언어로 채운다.
export function buildDefaultWarmupSteps(texts: WarmupDefaultTexts): WarmupStepDraft[] {
  const step = (title: string, description: string): WarmupStepDraft => ({
    ...emptyWarmupStep(),
    title,
    description,
    requirePhoto: true,
  });
  return [
    step(texts.dailyUseTitle, texts.dailyUseDescription),
    step(texts.likeTitle, texts.likeDescription),
    step(texts.followTitle, texts.followDescription),
    step(texts.repostTitle, texts.repostDescription),
  ];
}

// 웜업 단계 검사: 제목 필수, 제목·설명 글자 수. 이슈 키는 "{index}.title" · "{index}.description", 개수 초과는 "steps".
export function validateWarmupSteps(steps: WarmupStepDraft[]) {
  const issues: Record<string, { code: 'required' | 'tooLong' | 'tooMany'; max?: number }> = {};
  if (steps.length > WARMUP_LIMITS.stepsMax) {
    issues.steps = { code: 'tooMany', max: WARMUP_LIMITS.stepsMax };
  }
  steps.forEach((step, index) => {
    const title = step.title.trim();
    if (title === '') issues[`${index}.title`] = { code: 'required' };
    else if (title.length > WARMUP_LIMITS.title) {
      issues[`${index}.title`] = { code: 'tooLong', max: WARMUP_LIMITS.title };
    }
    if (step.description.trim().length > WARMUP_LIMITS.description) {
      issues[`${index}.description`] = { code: 'tooLong', max: WARMUP_LIMITS.description };
    }
  });
  return issues;
}
