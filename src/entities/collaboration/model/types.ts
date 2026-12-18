export type CollaborationForm = 'long' | 'single';
export type CollaborationStage = 'agreement' | 'warmup' | 'review' | 'active' | 'ended';

// 단계 하나의 상태: 제출 전 / 확인 대기 / 승인 / 보완 요청 (policy/collaboration 제출과 확인)
export type StepStatus = 'todo' | 'submitted' | 'approved' | 'revision';
export type Submittable = 'link' | 'photo' | 'note';

export interface CollaborationStep {
  id: string;
  /** account: 공고 플랫폼마다 자동으로 생기는 활동 계정 등록 (필수, 지울 수 없다) */
  kind: 'account' | 'warmup';
  /** 활동 계정 등록 단계의 플랫폼 (목업 · 예전 데이터는 없다) */
  platform?: 'tiktok' | 'instagram' | 'youtube' | null;
  title: string;
  description: string;
  /** 필요한 제출물 (회사가 켠 것만) */
  requires: Submittable[];
  status: StepStatus;
  submission: {
    link: string | null;
    photoCount: number;
    /** 인증 사진 서명 URL (실제 협업만, 10분). 목업이거나 만들지 못한 사진은 없음 */
    photoUrls?: (string | null)[];
    note: string | null;
    /** "YYYY-MM-DD" */
    submittedOn: string;
  } | null;
  /** 보완 요청 사유 (사유는 필수) */
  revisionReason: string | null;
}

export interface TeamNote {
  id: string;
  authorName: string;
  body: string;
  /** "YYYY-MM-DDTHH:mm" */
  at: string;
}

// 협업 조건 (조건서): 공고 값으로 자동 작성되고 회사의 추가 조건이 붙는다 (policy/collaboration-agreement).
export interface AgreementTerms {
  payType: 'per_video' | 'fixed';
  /** 통화별 최소 단위 (USD·EUR = cent, KRW = 원) */
  payAmount: number;
  currency: 'USD' | 'KRW' | 'EUR';
  /** 1인당 영상 수. 공고에 글자로만 적었으면 null 이고 videoCountText 에 있다 (2026-12-15) */
  videoCount: number | null;
  /** 공고에 글자로 적은 영상 수 (예: "3~5개") */
  videoCountText?: string | null;
  maxLengthSec: number;
  platforms: ('tiktok' | 'instagram' | 'youtube')[];
  usageRights: 'organic' | 'ads_30d' | 'ads_90d' | 'ads_180d' | 'ads_365d' | 'unlimited' | 'custom';
  /** 사용 권한을 직접 입력했을 때의 글 (usageRights = custom) */
  usageRightsText?: string | null;
  productShipping: boolean;
  /** 회사가 적은 추가 조건 (최대 2,000자) */
  additional: string | null;
}

// 크리에이터가 동의하기 전에 보는 브랜드 신원정보 (사업자 / 개인)
export interface BrandIdentity {
  kind: 'business' | 'individual';
  name: string;
  representative: string | null;
  address: string | null;
  phone: string;
  registrationNumber: string | null;
}

// 동의 뒤 조건을 바꾸려는 변경안. 한쪽이 내고 다른 쪽이 다시 동의해야 적용되고, 이전 버전은 지우지 않는다 (policy/collaboration-agreement 흐름 5).
export interface AgreementChange {
  id: string;
  proposedBy: 'brand' | 'creator';
  proposerName: string;
  /** "YYYY-MM-DD" */
  proposedOn: string;
  /** 바꾸려는 이유 (필수, 최대 500자) */
  note: string;
  /** 변경안을 낼 때 적용 중이던 조건서 (이전 버전) */
  baseTerms: AgreementTerms;
  /** 변경안이 적용되면 되는 조건서 전체 */
  terms: AgreementTerms;
  /** pending: 상대 응답 대기 / accepted / declined / withdrawn(제안한 쪽이 거둠) / expired(응답 기한 3일 안에 응답이 없음) */
  status: 'pending' | 'accepted' | 'declined' | 'withdrawn' | 'expired';
  /** 응답 기한 ("YYYY-MM-DD", 제안일 + 3일). 이 날이 지나도 응답이 없으면 만료된다 */
  expiresOn: string;
  respondedOn: string | null;
}

export interface Agreement {
  /** pending: 크리에이터 동의 대기 / accepted / declined / expired(7일 무응답) */
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  /** 조건서 버전 (처음 1, 변경안에 동의할 때마다 +1) */
  version: number;
  /** 변경안 기록 (최신이 마지막) */
  changes: AgreementChange[];
  /** 동의 기한 ("YYYY-MM-DD") */
  expiresOn: string | null;
  respondedOn: string | null;
  brandIdentity: BrandIdentity;
  terms: AgreementTerms;
}

export interface Collaboration {
  id: string;
  /** 지원 id (팀 메모는 지원에 붙는다) */
  applicationId: string;
  jobId: string;
  jobTitle: string;
  org: {
    id: string;
    slug: string;
    name: string;
    isVerified: boolean;
    industry: string;
    country: string;
  };
  managerName: string | null;
  creator: { handle: string; name: string; country: string; languages: string[] };
  form: CollaborationForm;
  stage: CollaborationStage;
  agreement: Agreement;
  /** 종료 사유 (조건 미동의로 끝난 경우) */
  endedReason: 'agreement_declined' | 'agreement_expired' | null;
  /** "YYYY-MM-DD" */
  selectedOn: string;
  startedOn: string | null;
  endedOn: string | null;
  /** 장기만: 활동 계정 등록 + 웜업 단계 */
  steps: CollaborationStep[];
  /** 등록한 활동 계정 링크 (장기) */
  accountLink: string | null;
  notes: TeamNote[];
  /** 이미 열린 채팅방 (없으면 첫 메시지를 보내며 열 수 있다) */
  conversationId: string | null;
  /** 후기를 이미 썼는지 */
  reviewed: boolean;
  /** 후기 기간(활동 중이거나 종료 후 14일 안)이 열려 있는지. 실제 협업은 읽을 때 정하고, 목업은 비워 두고 목업 기준일로 계산한다 */
  reviewWindowOpen?: boolean;
}

export const COLLABORATION_TABS = [
  'all',
  'agreement',
  'warmup',
  'review',
  'active',
  'ended',
] as const;
export type CollaborationTab = (typeof COLLABORATION_TABS)[number];

// 목업에서 "오늘". 후기 쓰기 기간(종료 후 14일) 계산에 쓴다. 렌더 중에 현재 시각을 읽으면 Cache Components 가 막아서 고정값을 쓴다.
export const COLLABORATION_MOCK_DAY = '2026-12-05';
export const REVIEW_WINDOW_DAYS = 14;
// 크리에이터가 조건에 동의해야 하는 기한 (초안, policy/collaboration-agreement)
export const AGREEMENT_RESPONSE_DAYS = 7;

export function stageOfTab(tab: CollaborationTab): CollaborationStage | null {
  return tab === 'all' ? null : tab;
}

// 변경안에 상대가 응답해야 하는 기한과, 거절당한 같은 내용을 다시 제안할 수 없는 기간 (policy/collaboration-agreement 흐름 5)
export const AGREEMENT_CHANGE_RESPONSE_DAYS = 3;
export const AGREEMENT_CHANGE_RETRY_DAYS = 7;

export const AGREEMENT_NOTE_MAX = 500;
export const AGREEMENT_ADDITIONAL_MAX = 2000;
