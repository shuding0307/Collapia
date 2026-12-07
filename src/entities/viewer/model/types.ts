export type ViewerRole = 'creator' | 'company' | 'manager' | 'admin';

export type OrgMemberRole = 'owner' | 'admin' | 'manager';

// 내가 active 멤버인 브랜드 (회사 계정은 자기 브랜드, 매니저는 연결된 브랜드들)
export interface ViewerOrg {
  slug: string;
  role: OrgMemberRole;
}

export interface Viewer {
  id: string;
  name: string;
  role: ViewerRole;
  /** 내 프로필 주소 (크리에이터 06-1 / 회사 03 / 매니저 04). 관리자는 없음. */
  profileHref: string | null;
  /** 프로필 사진 주소 (없으면 이름 첫 글자) */
  avatarUrl: string | null;
  orgs: ViewerOrg[];
}
