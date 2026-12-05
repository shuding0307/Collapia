export type ViewerRole = 'creator' | 'company' | 'manager' | 'admin';

export interface Viewer {
  id: string;
  name: string;
  role: ViewerRole;
  /** 내 프로필 주소 (크리에이터 06-1 / 회사 03 / 매니저 04). 관리자는 없음. */
  profileHref: string | null;
}
