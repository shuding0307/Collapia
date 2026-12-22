import {
  WARMUP_LIMITS,
  type FaceRequirement,
  type JobPlatform,
  type JobType,
  type PayType,
  type WarmupStepDraft,
} from '@/entities/job';
import type { CurrencyCode } from '@/shared/lib';
import type { Database } from '@/shared/types/database';

type UsageRights = Database['public']['Enums']['usage_rights'];

export type QuestionDraftKind = 'yes_no' | 'short_text' | 'long_text' | 'choice' | 'number' | 'url';

export interface QuestionDraft {
  id: string;
  kind: QuestionDraftKind;
  label: string;
  required: boolean;
  /** 예/아니오 질문: "아니오"면 자동 불합격 (크리에이터에게는 보이지 않는다) */
  knockoutOnNo: boolean;
  /** 숫자 질문: 최소값 (이보다 작으면 자동 불합격) */
  minValue: string;
  options: string[];
  allowMultiple: boolean;
}

// 웜업 단계 모양은 브랜드 기본 웜업 템플릿과 같아서 entities/job 에 둔다
export type { WarmupStepDraft } from '@/entities/job';

// 07 공고 등록 폼의 값. 숫자·날짜는 입력 그대로 글자로 들고 있다가 저장할 때 검사한다.
export interface AttachmentDraft {
  path: string;
  name: string;
}

export interface JobDraft {
  orgId: string;
  /** "이 공고의 협업 계약은 우리 브랜드가 책임집니다" (게시할 때마다 필수, 임시저장에는 필요 없다) */
  termsAck: boolean;
  /** 공고 제목 영어 버전. 영어 · 한국어 중 한 언어(제목 + 브리프)는 있어야 게시된다 */
  title: string;
  /** 공고 제목 한국어 버전. 한 언어만 쓰면 다른 언어 화면에도 그 글이 보이고, 운영팀이 번역을 올릴 수 있다 */
  titleKo: string;
  jobType: JobType;
  headcount: string;
  payType: PayType;
  /** 통화의 기본 단위 금액 (달러면 20 = $20) */
  payAmount: string;
  currency: CurrencyCode;
  videosPerCreator: string;
  videoLengthSec: string;
  isRolling: boolean;
  /** YYYY-MM-DD */
  deadline: string;
  /** 마감까지 남은 날 (미리보기용, 마감일을 고를 때 계산) */
  deadlineDaysLeft: number | null;
  platforms: JobPlatform[];
  otherPlatforms: string[];
  /** 기본값 없음: 게시하려면 골라야 한다 (2026-12-15) */
  faceRequirement: FaceRequirement | null;
  languages: string[];
  /** 비어 있으면 국가 무관 */
  countries: string[];
  productShipping: boolean;
  /** 기본값 없음: 게시하려면 골라야 한다 (2026-12-15) */
  sampleRequired: boolean | null;
  usageRights: UsageRights;
  /** 사용 권한을 직접 입력할 때의 글 (usageRights = custom) */
  usageRightsText: string;
  /** 브리프 영어 버전 (영어 제목과 함께) */
  brief: string;
  /** 브리프 한국어 버전 (한국어 제목과 함께) */
  briefKo: string;
  referenceUrls: string[];
  /** 올린 첨부 파일: 저장소 경로와 원래 파일 이름 (최대 JOB_LIMITS.attachmentsMax) */
  attachments: AttachmentDraft[];
  questions: QuestionDraft[];
  warmupSteps: WarmupStepDraft[];
}

export const EMPTY_JOB_DRAFT: JobDraft = {
  termsAck: false,
  orgId: '',
  title: '',
  titleKo: '',
  jobType: 'canvas_ugc',
  headcount: '',
  payType: 'per_video',
  payAmount: '',
  currency: 'USD',
  videosPerCreator: '',
  videoLengthSec: '30',
  isRolling: false,
  deadline: '',
  deadlineDaysLeft: null,
  platforms: [],
  otherPlatforms: [],
  faceRequirement: null,
  languages: [],
  // 크리에이터 국가는 한국이 기본이다 (2026-12-18). 한국 칩을 풀면 무관이 된다
  countries: ['KR'],
  productShipping: false,
  sampleRequired: null,
  usageRights: 'organic',
  usageRightsText: '',
  brief: '',
  briefKo: '',
  referenceUrls: [],
  attachments: [],
  questions: [],
  warmupSteps: [],
};

// 입력값 한도. DB check 와 API 3-5 에 있는 값을 그대로 쓴다.
export const JOB_LIMITS = {
  title: 100,
  brief: 5000,
  headcountMax: 100,
  /** 1인당 영상 수는 글자로 받는다 (예: "3~5개", 2026-12-15). 숫자만 쓰면 1~50 */
  videosText: 50,
  videosMax: 50,
  usageRightsText: 200,
  videoLengthMax: 90,
  otherPlatformsMax: 3,
  otherPlatformLength: 30,
  countriesMax: 30,
  referenceUrlsMax: 5,
  attachmentsMax: 5,
  questionsMax: 10,
  questionLabel: 200,
  questionOptionsMax: 10,
  optionLabel: 100,
  warmupStepsMax: WARMUP_LIMITS.stepsMax,
  warmupTitle: WARMUP_LIMITS.title,
  warmupDescription: WARMUP_LIMITS.description,
} as const;

// 공고 글(제목·브리프)의 언어 버전. 영어 · 한국어 중 하나 이상 (2026-12-15, policy/language-and-translation)
export type JobContentLang = 'en' | 'ko';
export const JOB_CONTENT_LANGS: readonly JobContentLang[] = ['en', 'ko'];

// 미인증 브랜드가 동시에 게시할 수 있는 공고 수 (policy/brand-verification 미인증 브랜드 안전장치)
export const UNVERIFIED_POST_LIMIT = 3;

export const VIDEO_LENGTH_PRESETS = [15, 30, 60] as const;

export interface PostingOrg {
  id: string;
  name: string;
  isVerified: boolean;
  /** 지금 게시 중인 공고 수 */
  openJobCount: number;
}

/** 제목 · 브리프는 영어 · 한국어 중 하나 이상만 쓰면 된다. 다른 언어 탭에 글이 있으면 이 탭은 필수 표시(*)를 뺀다 */
export function isContentRequired(draft: JobDraft, lang: JobContentLang) {
  const other = lang === 'ko' ? [draft.title, draft.brief] : [draft.titleKo, draft.briefKo];
  return other.every((text) => text.trim() === '');
}
