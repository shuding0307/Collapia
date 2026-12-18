import { FACE_REQUIREMENTS, JOB_PLATFORMS, JOB_TYPES, PAY_TYPES } from '@/entities/job';
import { checkLanguages } from '@/shared/config/languages';

import { classifyVideoLink } from './links';
import { JOB_LIMITS, type JobDraft, type PostingOrg, UNVERIFIED_POST_LIMIT } from './draft';

export interface Issue {
  code:
    | 'required'
    | 'termsAckRequired'
    | 'tooLong'
    | 'range'
    | 'invalidNumber'
    | 'deadlinePast'
    | 'needPlatform'
    | 'tooMany'
    | 'invalidUrl'
    | 'notAllowedDomain'
    | 'unknownOption'
    | 'orgPostLimit'
    | 'needOneLang'
    | 'langPair';
  params?: Record<string, number>;
}
export type Issues = Record<string, Issue>;

// 2단계(지원서 질문 · 웜업 · 동의)에 있는 칸. 나머지는 1단계(1~4) 칸이다 (2026-12-15 공고 등록 두 단계)
const STEP_TWO_FIELDS = ['termsAck', 'questions', 'warmupSteps'];

export function isStepOneField(field: string) {
  return !STEP_TWO_FIELDS.some((key) => field === key || field.startsWith(`${key}.`));
}

function integerIn(value: string, min: number, max: number): Issue | null {
  const text = value.trim();
  if (text === '') return { code: 'required' };
  if (!/^\d{1,9}$/.test(text)) return { code: 'invalidNumber' };
  const number = Number(text);
  return number < min || number > max ? { code: 'range', params: { min, max } } : null;
}

function tooLong(value: string, max: number): Issue | null {
  return value.length > max ? { code: 'tooLong', params: { max } } : null;
}

// 임시저장은 형식만 본다 (인증 전에도 부분 저장 가능, API saveJobDraft). 게시는 모든 필수 항목을 본다 (publishJob).
export function validateJobDraft(
  draft: JobDraft,
  options: { mode: 'draft' | 'publish'; today: string; org: PostingOrg | null },
): Issues {
  const issues: Issues = {};
  const isPublish = options.mode === 'publish';
  const need = (field: string, empty: boolean) => {
    if (isPublish && empty) issues[field] = { code: 'required' };
  };

  need('orgId', !draft.orgId);
  if (isPublish && !draft.termsAck) issues.termsAck = { code: 'termsAckRequired' };
  if (!JOB_TYPES.includes(draft.jobType)) issues.jobType = { code: 'unknownOption' };
  if (!PAY_TYPES.includes(draft.payType)) issues.payType = { code: 'unknownOption' };
  if (draft.faceRequirement === null) need('faceRequirement', true);
  else if (!FACE_REQUIREMENTS.includes(draft.faceRequirement))
    issues.faceRequirement = { code: 'unknownOption' };
  need('sampleRequired', draft.sampleRequired === null);
  need('productShipping', draft.productShipping === null);

  const checkInteger = (field: string, value: string, min: number, max: number) => {
    if (value.trim() === '' && !isPublish) return;
    const issue = integerIn(value, min, max);
    if (issue) issues[field] = issue;
  };
  checkInteger('headcount', draft.headcount, 1, JOB_LIMITS.headcountMax);
  // 1인당 영상 수는 글자 (예: "3~5개"). 숫자만 쓰면 1~50 (2026-12-15)
  const videos = draft.videosPerCreator.trim();
  need('videosPerCreator', videos === '');
  if (videos.length > JOB_LIMITS.videosText)
    issues.videosPerCreator = { code: 'tooLong', params: { max: JOB_LIMITS.videosText } };
  else if (/^\d+$/.test(videos)) checkInteger('videosPerCreator', videos, 1, JOB_LIMITS.videosMax);
  checkInteger('videoLengthSec', draft.videoLengthSec, 1, JOB_LIMITS.videoLengthMax);

  const amount = draft.payAmount.trim();
  if (amount === '') need('payAmount', true);
  else if (!/^\d{1,9}(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0)
    issues.payAmount = { code: 'invalidNumber' };

  if (!draft.isRolling) {
    if (draft.deadline === '') need('deadline', true);
    else if (draft.deadline < options.today) issues.deadline = { code: 'deadlinePast' };
  }

  if (draft.platforms.some((value) => !JOB_PLATFORMS.includes(value)))
    issues.platforms = { code: 'unknownOption' };
  if (draft.otherPlatforms.length > JOB_LIMITS.otherPlatformsMax) {
    issues.otherPlatforms = { code: 'tooMany', params: { max: JOB_LIMITS.otherPlatformsMax } };
  } else if (
    draft.otherPlatforms.some((value) => value.trim().length > JOB_LIMITS.otherPlatformLength)
  ) {
    issues.otherPlatforms = { code: 'tooLong', params: { max: JOB_LIMITS.otherPlatformLength } };
  }
  // 기타 플랫폼은 추가하면 입력이 필수 (게시할 때만 본다, 2026-12-15)
  if (isPublish) {
    draft.otherPlatforms.forEach((value, index) => {
      if (value.trim() === '') issues[`otherPlatforms.${index}`] = { code: 'required' };
    });
  }
  // 플랫폼이나 기타 플랫폼 중 하나는 있어야 게시할 수 있다 (policy/jobs-and-applications)
  if (
    isPublish &&
    draft.platforms.length === 0 &&
    draft.otherPlatforms.filter((value) => value.trim()).length === 0
  ) {
    issues.platforms = { code: 'needPlatform' };
  }

  // 사용 언어는 목록 코드나 직접 입력한 글자 모두 받는다 (shared/config/languages). 비어 있으면 게시할 때만 막는다.
  // 사용 권한 직접 입력 (2026-12-15)
  if (draft.usageRights === 'custom') {
    const usage = draft.usageRightsText.trim();
    need('usageRightsText', usage === '');
    if (usage.length > JOB_LIMITS.usageRightsText)
      issues.usageRightsText = { code: 'tooLong', params: { max: JOB_LIMITS.usageRightsText } };
  }

  const languageIssue = checkLanguages(draft.languages, { isRequired: false });
  if (languageIssue) issues.languages = languageIssue;
  need('languages', draft.languages.length === 0);
  if (draft.countries.length > JOB_LIMITS.countriesMax)
    issues.countries = { code: 'tooMany', params: { max: JOB_LIMITS.countriesMax } };

  // 공고 글: 영어 · 한국어 중 한 언어 이상 (2026-12-15). 쓴 언어는 제목 · 브리프를 함께 (게시할 때만 짝을 본다)
  const versions = [
    {
      title: 'title',
      brief: 'brief',
      titleText: draft.title.trim(),
      briefText: draft.brief.trim(),
    },
    {
      title: 'titleKo',
      brief: 'briefKo',
      titleText: draft.titleKo.trim(),
      briefText: draft.briefKo.trim(),
    },
  ];
  versions.forEach((version) => {
    const titleLong = tooLong(version.titleText, JOB_LIMITS.title);
    if (titleLong) issues[version.title] = titleLong;
    const briefLong = tooLong(version.briefText, JOB_LIMITS.brief);
    if (briefLong) issues[version.brief] = briefLong;
    if (!isPublish) return;
    if (version.titleText === '' && version.briefText !== '' && !issues[version.title])
      issues[version.title] = { code: 'langPair' };
    if (version.briefText === '' && version.titleText !== '' && !issues[version.brief])
      issues[version.brief] = { code: 'langPair' };
  });
  if (
    isPublish &&
    versions.every((version) => version.titleText === '' && version.briefText === '')
  ) {
    issues.title = { code: 'needOneLang' };
    issues.titleKo = { code: 'needOneLang' };
  }

  if (draft.referenceUrls.length > JOB_LIMITS.referenceUrlsMax) {
    issues.referenceUrls = { code: 'tooMany', params: { max: JOB_LIMITS.referenceUrlsMax } };
  }
  draft.referenceUrls.forEach((url, index) => {
    if (!url.trim()) return;
    if (!/^https:\/\//i.test(url.trim())) issues[`referenceUrls.${index}`] = { code: 'invalidUrl' };
    else if (!classifyVideoLink(url))
      issues[`referenceUrls.${index}`] = { code: 'notAllowedDomain' };
  });
  if (draft.attachmentNames.length > JOB_LIMITS.attachmentsMax) {
    issues.attachments = { code: 'tooMany', params: { max: JOB_LIMITS.attachmentsMax } };
  }

  if (draft.questions.length > JOB_LIMITS.questionsMax)
    issues.questions = { code: 'tooMany', params: { max: JOB_LIMITS.questionsMax } };
  draft.questions.forEach((question, index) => {
    const key = `questions.${index}`;
    const label = question.label.trim();
    if (label === '') issues[`${key}.label`] = { code: 'required' };
    else {
      const long = tooLong(label, JOB_LIMITS.questionLabel);
      if (long) issues[`${key}.label`] = long;
    }
    if (question.kind === 'choice') {
      const options = question.options.map((option) => option.trim()).filter(Boolean);
      if (options.length < 2) issues[`${key}.options`] = { code: 'required' };
      else if (options.length > JOB_LIMITS.questionOptionsMax) {
        issues[`${key}.options`] = {
          code: 'tooMany',
          params: { max: JOB_LIMITS.questionOptionsMax },
        };
      }
    }
    if (
      question.kind === 'number' &&
      question.minValue.trim() !== '' &&
      !/^\d{1,9}$/.test(question.minValue.trim())
    ) {
      issues[`${key}.minValue`] = { code: 'invalidNumber' };
    }
  });

  // 웜업 단계는 캔버스 UGC 일 때만, 최대 10개 (ADR-0018)
  if (draft.jobType === 'canvas_ugc') {
    if (draft.warmupSteps.length > JOB_LIMITS.warmupStepsMax) {
      issues.warmupSteps = { code: 'tooMany', params: { max: JOB_LIMITS.warmupStepsMax } };
    }
    draft.warmupSteps.forEach((step, index) => {
      const key = `warmupSteps.${index}`;
      if (step.title.trim() === '') issues[`${key}.title`] = { code: 'required' };
      else {
        const long = tooLong(step.title.trim(), JOB_LIMITS.warmupTitle);
        if (long) issues[`${key}.title`] = long;
      }
      const long = tooLong(step.description.trim(), JOB_LIMITS.warmupDescription);
      if (long) issues[`${key}.description`] = long;
    });
  }

  // 미인증 브랜드는 동시에 게시할 수 있는 공고가 3개까지 (게시할 때만 확인)
  if (
    isPublish &&
    options.org &&
    !options.org.isVerified &&
    options.org.openJobCount >= UNVERIFIED_POST_LIMIT
  ) {
    issues.orgId = { code: 'orgPostLimit', params: { limit: UNVERIFIED_POST_LIMIT } };
  }
  return issues;
}
