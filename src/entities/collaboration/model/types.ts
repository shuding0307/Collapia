export type CollaborationForm = 'long' | 'single';
export type CollaborationStage = 'agreement' | 'warmup' | 'review' | 'active' | 'ended';

// 단계 하나의 상태: 제출 전 / 확인 대기 / 승인 / 보완 요청 (policy/collaboration 제출과 확인)
export type StepStatus = 'todo' | 'submitted' | 'approved' | 'revision';
export type Submittable = 'link' | 'photo' | 'note';

export interface CollaborationStep {
  id: string;
  /** account: 공고 플랫폼마다 자동으로 생기는 활동 계정 등록 (필수, 지울 수 없다) */
  kind: 'account' | 'warmup';
  title: string;
  description: string;
  /** 필요한 제출물 (회사가 켠 것만) */
  requires: Submittable[];
  status: StepStatus;
  submission: {
    link: string | null;
    photoCount: number;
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

// 표준 협업 조건 (조건서): 공고 값으로 자동 작성되고 회사의 추가 조건이 붙는다 (policy/collaboration-agreement).
export interface AgreementTerms {
  payType: 'per_video' | 'fixed';
  /** 통화별 최소 단위 (USD·EUR = cent, KRW = 원) */
  payAmount: number;
  currency: 'USD' | 'KRW' | 'EUR';
  videoCount: number;
  maxLengthSec: number;
  platforms: ('tiktok' | 'instagram' | 'youtube')[];
  usageRights: 'organic' | 'ads_30d' | 'ads_90d' | 'unlimited';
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

export interface Agreement {
  /** pending: 크리에이터 동의 대기 / accepted / declined / expired(7일 무응답) */
  status: 'pending' | 'accepted' | 'declined' | 'expired';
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
