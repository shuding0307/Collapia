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
    | 'needEnglish'
    | 'koPair';
  params?: Record<string, number>;
}
export type Issues = Record<string, Issue>;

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

const HANGUL = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;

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
  const title = draft.title.trim();
  need('title', title === '');
  const titleLong = tooLong(title, JOB_LIMITS.title);
  if (titleLong) issues.title = titleLong;
  if (!JOB_TYPES.includes(draft.jobType)) issues.jobType = { code: 'unknownOption' };
  if (!PAY_TYPES.includes(draft.payType)) issues.payType = { code: 'unknownOption' };
  if (!FACE_REQUIREMENTS.includes(draft.faceRequirement))
    issues.faceRequirement = { code: 'unknownOption' };

  const checkInteger = (field: string, value: string, min: number, max: number) => {
    if (value.trim() === '' && !isPublish) return;
    const issue = integerIn(value, min, max);
    if (issue) issues[field] = issue;
  };
  checkInteger('headcount', draft.headcount, 1, JOB_LIMITS.headcountMax);
  checkInteger('videosPerCreator', draft.videosPerCreator, 1, JOB_LIMITS.videosMax);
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
  // 플랫폼이나 기타 플랫폼 중 하나는 있어야 게시할 수 있다 (policy/jobs-and-applications)
  if (
    isPublish &&
    draft.platforms.length === 0 &&
    draft.otherPlatforms.filter((value) => value.trim()).length === 0
  ) {
    issues.platforms = { code: 'needPlatform' };
  }

  // 사용 언어는 목록 코드나 직접 입력한 글자 모두 받는다 (shared/config/languages). 비어 있으면 게시할 때만 막는다.
  const languageIssue = checkLanguages(draft.languages, { isRequired: false });
  if (languageIssue) issues.languages = languageIssue;
  need('languages', draft.languages.length === 0);
  if (draft.countries.length > JOB_LIMITS.countriesMax)
    issues.countries = { code: 'tooMany', params: { max: JOB_LIMITS.countriesMax } };

  const briefLong = tooLong(draft.brief, JOB_LIMITS.brief);
  if (briefLong) issues.brief = briefLong;
  need('brief', draft.brief.trim() === '');

  // 영어 버전(제목·브리프)은 영어로 쓴다: 게시할 때 한글이 있으면 막고 한국어 탭으로 안내한다 (2026-12-15)
  if (isPublish && !issues.title && HANGUL.test(title)) issues.title = { code: 'needEnglish' };
  if (isPublish && !issues.brief && HANGUL.test(draft.brief))
    issues.brief = { code: 'needEnglish' };

  // 한국어 버전은 선택. 쓰면 제목·브리프를 함께 (게시할 때만 짝을 본다)
  const titleKo = draft.titleKo.trim();
  const briefKo = draft.briefKo.trim();
  const titleKoLong = tooLong(titleKo, JOB_LIMITS.title);
  if (titleKoLong) issues.titleKo = titleKoLong;
  const briefKoLong = tooLong(briefKo, JOB_LIMITS.brief);
  if (briefKoLong) issues.briefKo = briefKoLong;
  if (isPublish && !issues.titleKo && titleKo === '' && briefKo !== '')
    issues.titleKo = { code: 'koPair' };
  if (isPublish && !issues.briefKo && briefKo === '' && titleKo !== '')
    issues.briefKo = { code: 'koPair' };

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
