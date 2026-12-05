export type ManagerKind = 'individual' | 'agency';

// 매니저가 "이 브랜드 담당으로 연결해 주세요"라고 보낸 요청
export interface ManagerRequest {
  id: string;
  managerId: string;
  name: string;
  kind: ManagerKind;
  agencyName: string | null;
  /** "YYYY-MM-DD" */
  requestedOn: string;
  message: string | null;
}

// 회사가 이메일(또는 COLLAPIA 아이디)로 보낸 초대
export interface SentInvite {
  id: string;
  /** 보낸 곳: 이메일 또는 COLLAPIA 아이디 */
  to: string;
  sentOn: string;
  expiresOn: string;
  status: 'pending' | 'expired';
}

export interface ConnectedManager {
  id: string;
  name: string;
  agencyName: string | null;
  openJobCount: number;
  /** "YYYY-MM-DD" */
  since: string;
}

export interface OrgConnections {
  requests: ManagerRequest[];
  invites: SentInvite[];
  managers: ConnectedManager[];
}

// 초대는 7일 동안 유효하다 (와이어프레임 05-1). 정책 문서에는 아직 없어서 확인이 필요하다.
export const INVITE_VALID_DAYS = 7;

// 목업에서 "오늘". 렌더 중에 현재 시각을 읽으면 Cache Components 가 막아서 고정값을 쓴다.
export const MOCK_TODAY = '2026-12-05';

export function daysUntil(date: string, from: string = MOCK_TODAY) {
  const diff = (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000;
  return Math.max(0, Math.round(diff));
}

export function addDays(date: string, days: number) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}
