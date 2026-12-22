import type { Database } from '@/shared/types/database';

type Enums = Database['public']['Enums'];

export type ApplicationStatus = Enums['application_status'];
export type RejectionReasonCode = Enums['rejection_reason_code'];

export type MyApplicationTab = 'all' | 'active' | 'selected' | 'closed' | 'offers';

export const MY_APPLICATION_TABS: readonly MyApplicationTab[] = [
  'all',
  'active',
  'selected',
  'closed',
  'offers',
];

interface CardBase {
  id: string;
  jobId: string;
  jobTitle: string;
  orgName: string;
  managerName: string | null;
  /** 회사가 직접 채팅을 걸어 방이 열린 경우에만 있다 (ADR-0020). 지원·제안만으로는 null */
  conversationId: string | null;
}

// 내가 낸 지원 (12). 날짜는 "YYYY-MM-DD".
export interface MyApplicationItem extends CardBase {
  kind: 'application';
  status: ApplicationStatus;
  appliedOn: string;
  /** 취소·만료·불합격 결과가 난 날 */
  endedOn: string | null;
  /** 상시모집 만료 뒤 샘플 링크 기록이 지워지는 날 */
  sampleDeleteOn: string | null;
  rejection: { code: RejectionReasonCode; note: string | null } | null;
  collaborationId: string | null;
}

// 회사가 먼저 보낸 제안 (받은 제안 탭)
export interface MyOfferItem extends CardBase {
  kind: 'offer';
  offeredOn: string;
  /** 제안에 붙인 회사 메시지 (채팅 메시지가 아니라 제안 카드의 글) */
  message: string | null;
}

export type MyApplicationCard = MyApplicationItem | MyOfferItem;

export const IN_PROGRESS_STATUSES: readonly ApplicationStatus[] = [
  'applied',
  'reviewing',
  'selected',
];
export const ENDED_STATUSES: readonly ApplicationStatus[] = ['rejected', 'withdrawn', 'expired'];

export function matchesTab(card: MyApplicationCard, tab: MyApplicationTab) {
  if (tab === 'all') return true;
  if (tab === 'offers') return card.kind === 'offer';
  if (card.kind === 'offer') return false;
  if (tab === 'active') return IN_PROGRESS_STATUSES.includes(card.status);
  if (tab === 'selected') return card.status === 'selected';
  return ENDED_STATUSES.includes(card.status);
}

export function countByTab(cards: MyApplicationCard[]): Record<MyApplicationTab, number> {
  return Object.fromEntries(
    MY_APPLICATION_TABS.map((tab) => [tab, cards.filter((card) => matchesTab(card, tab)).length]),
  ) as Record<MyApplicationTab, number>;
}

// 이 공고에 내가 한 지원 (지원 버튼 · 지원 화면 분기에 쓴다)
export interface MyApplicationForJob {
  status: ApplicationStatus;
}
