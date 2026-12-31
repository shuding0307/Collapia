// A4 회원 관리 (spec/admin.md A4, policy/reports-and-sanctions)
export const ADMIN_USER_KINDS = ['creator', 'company', 'manager'] as const;
export type AdminUserKind = (typeof ADMIN_USER_KINDS)[number];

export const ADMIN_USER_TABS = ['all', 'creator', 'company', 'manager', 'suspended'] as const;
export type AdminUserTab = (typeof ADMIN_USER_TABS)[number];

export function parseAdminUserTab(value: string | null | undefined): AdminUserTab {
  return ADMIN_USER_TABS.find((tab) => tab === value) ?? 'all';
}

export const SIGNUP_PATHS = ['email', 'google', 'kakao'] as const;
export type SignupPath = (typeof SIGNUP_PATHS)[number];

export const USER_VERIFICATION_FILTERS = ['verified', 'reviewing', 'none'] as const;
export type UserVerificationFilter = (typeof USER_VERIFICATION_FILTERS)[number];

export type UserVerification =
  | { state: 'none' }
  | { state: 'reviewing' }
  | {
      state: 'verified';
      brandName: string;
      method: 'domainEmail' | 'businessLicense' | 'brandInvite' | 'other';
    };

export type UserStatus = 'active' | 'suspended';

export type ModerationEntry = { id: string; at: string; by: string } & (
  | { kind: 'warn'; note: string }
  | { kind: 'suspend'; note: string; until: string | null }
  | { kind: 'unsuspend' }
  | { kind: 'revokeVerification'; note: string }
  | {
      kind: 'verificationApproved';
      brandName: string;
      method: 'brandInvite' | 'businessLicense' | 'domainEmail' | 'other';
    }
);

// 연락처(이메일·전화)는 목록·상세에서 가려진 값만 내려가고, "보기"로 사유를 남겨야 열린다.
export interface AdminUser {
  id: string;
  name: string;
  /** 온보딩(역할·이름 입력)을 끝냈는지. 끝내지 않은 가입자는 이름이 비어 있다 */
  onboarded: boolean;
  kind: AdminUserKind;
  /** 소속·대행 브랜드 (회사명, 에이전시명) */
  affiliation: string | null;
  emailMasked: string;
  signupPath: SignupPath;
  joinedOn: string;
  verification: UserVerification;
  activity: {
    jobs: number;
    drafts: number;
    applications: number;
    selections: number;
    chatRooms: number;
    reportsReceived: number;
  };
  warningCount: number;
  status: UserStatus;
  /** 정지 끝나는 날 ("YYYY-MM-DD"), 기간 없는 정지는 null */
  suspendedUntil: string | null;
  history: ModerationEntry[];
  profileHref: string | null;
}

export const WARNINGS_FOR_SUSPENSION_REVIEW = 3;

export function needsSuspensionReview(user: Pick<AdminUser, 'warningCount' | 'status'>) {
  return user.status === 'active' && user.warningCount >= WARNINGS_FOR_SUSPENSION_REVIEW;
}

export function matchesAdminUserTab(user: AdminUser, tab: AdminUserTab) {
  if (tab === 'all') return true;
  if (tab === 'suspended') return user.status === 'suspended';
  return user.kind === tab;
}

export const SUSPENSION_DURATIONS = ['7', '30', 'indefinite'] as const;
export type SuspensionDuration = (typeof SUSPENSION_DURATIONS)[number];

export const USER_ACTION_MESSAGE_MAX = 500;
export const CONTACT_REASON_MAX = 200;
