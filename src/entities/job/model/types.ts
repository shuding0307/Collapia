import type { Database } from '@/shared/types/database';

type Enums = Database['public']['Enums'];

export type JobType = Enums['job_type'];
export type JobPlatform = Enums['platform'];
export type FaceRequirement = Enums['face_requirement'];
export type PayType = Enums['pay_type'];
export type CurrencyCode = Enums['currency_code'];
export type UsageRights = Enums['usage_rights'];
export type JobStatus = Enums['job_status'];

export const JOB_TYPES: readonly JobType[] = ['canvas_ugc', 'single_ugc', 'review_unboxing'];
export const JOB_PLATFORMS: readonly JobPlatform[] = ['tiktok', 'instagram', 'youtube'];
export const FACE_REQUIREMENTS: readonly FaceRequirement[] = ['required', 'any', 'not_allowed'];
export const PAY_TYPES: readonly PayType[] = ['per_video', 'fixed'];

// 목록 카드에 필요한 값만 담은 공고 요약 (09 상세는 별도 모델).
export interface JobSummary {
  id: string;
  title: string;
  org: { id: string; slug: string; name: string; logoUrl: string | null; isVerified: boolean };
  managerName: string | null;
  /** 공고에 보이는 사진: 올린 사람의 프로필 사진, 없으면 브랜드 로고, 둘 다 없으면 이름 첫 글자 (2026-12-22) */
  photoUrl: string | null;
  jobType: JobType;
  platforms: JobPlatform[];
  otherPlatforms: string[];
  /** 게시된 공고는 항상 있다. 작성 중 미리보기에서만 비어 있을 수 있다 */
  faceRequirement: FaceRequirement | null;
  languages: string[];
  countries: string[];
  payType: PayType;
  /** 통화별 최소 단위 (USD·EUR = cent, KRW = 원) */
  payAmount: number;
  currency: CurrencyCode;
  /** 정렬·필터용 달러 환산값 (cent) */
  payUsdEquiv: number;
  headcount: number;
  applicantCount: number;
  videoLengthSec: number;
  isRolling: boolean;
  /** 마감(직접 마감 · 기한 지남 · 정원 충족)된 공고. 공고 찾기에서 마감 표시로 보인다 (2026-12-31) */
  isClosed: boolean;
  /** 마감까지 남은 날 (오늘 마감 = 0). 상시모집·마감된 공고는 null */
  daysLeft: number | null;
  productShipping: boolean;
  sampleRequired: boolean;
  createdAt: string;
}

export type JobQuestionKind =
  'yes_no' | 'single_choice' | 'multi_choice' | 'number' | 'short_text' | 'long_text' | 'url';

// 크리에이터에게 보이는 지원서 질문. 자동 불합격 조건(knockout)은 담지 않는다 (API 3-5).
export interface JobQuestion {
  id: string;
  kind: JobQuestionKind;
  label: string;
  required: boolean;
  options?: string[];
}

export interface ReferenceVideo {
  platform: JobPlatform;
  url: string;
}

// 운영팀 처리 안내: 숨김 또는 수정 요청과 그때 적은 사유 (사유 없이 숨긴 경우 message 는 빈 문자열)
export interface JobModerationNotice {
  kind: 'hidden' | 'editRequested';
  message: string;
}

// 09 공고 상세에 필요한 값. 카드(JobSummary)에 상세 정보를 더한다.
export interface JobDetail extends JobSummary {
  status: JobStatus;
  /** 운영팀이 숨긴 공고 (브랜드 멤버·지원자에게만 보인다) */
  isHidden?: boolean;
  /** 운영팀이 남긴 처리 사유 (그 브랜드 멤버·관리자만 읽힌다): 숨김 · 수정 요청 */
  moderation?: JobModerationNotice | null;
  /** 제목·브리프가 쓰인 언어 (화면 언어와 다르면 "번역 보기") */
  contentLang: 'ko' | 'en';
  brief: string;
  /** 보여 주는 제목·브리프가 운영팀이 번역해 채운 것이면, 브랜드가 쓴 원문 ("원문 보기") */
  adminOriginal?: { lang: 'ko' | 'en'; title: string; brief: string } | null;
  /** 번역문. translateText (ADR-0017) 로 만든다 (번역 연결 전이라 아직 없다). */
  translation: { title: string; brief: string; questions: Record<string, string> } | null;
  referenceVideos: ReferenceVideo[];
  usageRights: UsageRights;
  /** 사용 권한을 직접 입력했을 때의 글 (usageRights = custom, 2026-12-15) */
  usageRightsText: string | null;
  videosPerCreator: number;
  /** 1인당 영상 수를 글자로 적었으면 그 글 (예: "3~5개", 2026-12-15) */
  videosPerCreatorText: string | null;
  /** 마감일 (상시모집은 null) */
  deadline: string | null;
  selectedCount: number;
  managerId: string | null;
  questions: JobQuestion[];
}
