// 매니저가 받은 브랜드 초대 (05-2)
export interface ReceivedInvite {
  id: string;
  orgId: string;
  orgName: string;
  isVerified: boolean;
  invitedBy: string;
  /** "YYYY-MM-DD" */
  receivedOn: string;
  expiresOn: string;
}

// 매니저가 브랜드에 보낸 연결 요청과 그 결과
export interface SentRequest {
  id: string;
  orgId: string;
  orgName: string;
  isVerified: boolean;
  requestedOn: string;
  status: 'pending' | 'connected' | 'declined';
  /** 수락·거절된 날 */
  resolvedOn: string | null;
}

export interface BrandSearchResult {
  id: string;
  name: string;
  industry: string;
  domain: string | null;
  isVerified: boolean;
  /** 이미 내가 담당 매니저로 연결된 브랜드 */
  isConnected: boolean;
}

export interface BrandLinks {
  invites: ReceivedInvite[];
  requests: SentRequest[];
}

// 거절된 브랜드에는 이 기간이 지나야 다시 요청할 수 있다 (와이어프레임 05-2, 정책 문서에는 아직 없음).
export const REREQUEST_WAIT_DAYS = 7;
export const REQUEST_MESSAGE_MAX = 300;
