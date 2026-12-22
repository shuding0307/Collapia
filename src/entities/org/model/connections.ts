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
}

// 초대할 때 고르는 역할: 외부 담당 매니저(기본) | 사원. 둘 다 브랜드 권한은 manager 다.
export type InviteRoleTitle = 'external_manager' | 'employee';

// 회사가 이메일(또는 COLLAPIA 아이디)로 보낸 초대
export interface SentInvite {
  id: string;
  /** 보낸 곳: 이메일 또는 COLLAPIA 아이디 */
  to: string;
  sentOn: string;
  expiresOn: string;
  status: 'pending' | 'expired';
  roleTitle?: InviteRoleTitle;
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

// 초대는 14일 동안 유효하다 (DB `org_invites.expires_at` 기본값 그대로, 2026-12-05 결정).
export const INVITE_VALID_DAYS = 14;

// 오늘 ("YYYY-MM-DD", UTC 기준). 요청 시점에 정해지는 화면과 이벤트 처리에서만 부른다.
export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function daysUntil(date: string, from: string) {
  const diff = (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000;
  return Math.max(0, Math.round(diff));
}

export function addDays(date: string, days: number) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}
