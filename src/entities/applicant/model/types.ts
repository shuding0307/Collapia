import type { Database } from '@/shared/types/database';

type Enums = Database['public']['Enums'];

export type ApplicantStatus = Extract<
  Enums['application_status'],
  'applied' | 'reviewing' | 'selected' | 'rejected'
>;

// 보드의 열 순서 (spec/applications.md 13)
export const APPLICANT_STATUSES: readonly ApplicantStatus[] = [
  'applied',
  'reviewing',
  'selected',
  'rejected',
];

export function isApplicantStatus(value: string): value is ApplicantStatus {
  return (APPLICANT_STATUSES as readonly string[]).includes(value);
}

export type FaceVisibility = Enums['face_visibility'];

export interface TeamNote {
  id: string;
  authorName: string;
  body: string;
  /** "YYYY-MM-DDTHH:mm" */
  at: string;
  /** 내가 쓴 메모인지 (지우기는 작성자만). 목업은 비워 두고 누구나 지울 수 있게 보여 준다 */
  isMine?: boolean;
}

// 지원자에게 보낸 브랜드 의견 (일방 전달). 크리에이터가 처음 연 날짜가 있으면 읽음으로 보여준다.
export interface SentFeedback {
  id: string;
  authorName: string;
  body: string;
  at: string;
  readAt: string | null;
}

export interface ApplicantSample {
  url: string;
  addedOn: string;
  /** 의견을 받은 뒤 크리에이터가 새로 보낸 샘플 */
  afterFeedback: boolean;
}

export interface Applicant {
  /** 지원 id */
  id: string;
  creator: {
    handle: string;
    name: string;
    country: string;
    languages: string[];
    faceVisibility: FaceVisibility;
  };
  status: ApplicantStatus;
  /** "YYYY-MM-DD" */
  appliedOn: string;
  /** 같은 공고에 지원 취소·만료 뒤 다시 지원한 사람 (불합격한 사람은 다시 지원할 수 없다) */
  reapplied: boolean;
  samples: ApplicantSample[];
  /** 공고의 필수 조건 충족 여부. 충족하지 못한 항목이 있으면 그 이름이 들어 있다. */
  requirements: { failed: ('language' | 'country' | 'face' | 'question')[] };
  /** lang 는 자유 입력 답변이 쓰인 언어 (보는 사람 언어와 다르면 "번역 보기" 대상). 예·아니요·숫자 답변은 없다. */
  answers: { question: string; answer: string; lang?: 'ko' | 'en' }[];
  portfolio: { id: string; title: string; url: string }[];
  selectedOn: string | null;
  /** canReopen: 불합격 24시간 안이라 검토 중으로 되돌릴 수 있는지 (시각은 서버가 판단한다) */
  rejection: { code: string | null; note: string | null; at: string; canReopen: boolean } | null;
  notes: TeamNote[];
  feedbacks: SentFeedback[];
}

export interface ApplicantJobStats {
  jobId: string;
  title: string;
  headcount: number;
  /** 마감일 ("YYYY-MM-DD"), 상시모집은 null */
  deadline: string | null;
  managerName: string | null;
  orgName: string;
}

// 필터 (얼굴 노출, 언어, 샘플 제출 여부) + 보기 방식 + 모바일 상태 칩
export type ApplicantView = 'board' | 'list';
export type SampleFilter = 'submitted' | 'missing';

export interface ApplicantFilters {
  view: ApplicantView | null;
  status: ApplicantStatus | null;
  face: FaceVisibility | null;
  language: string | null;
  sample: SampleFilter | null;
}

// 목업에서 "지금". 불합격 되돌리기 24시간 계산에 쓴다. 렌더 중에 현재 시각을 읽으면 Cache Components 가 막아서 고정값을 쓴다.
export const APPLICANT_MOCK_NOW = '2026-12-05T18:00';
