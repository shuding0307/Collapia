// A2 인증 승인 (spec/admin.md A2, policy/brand-verification)
// 이미 인증된 브랜드의 초대로 받는 배지는 브랜드가 수락하면 바로 붙으므로 관리자 목록에 오지 않는다.
export const VERIFICATION_METHODS = ['domainEmail', 'businessLicense', 'other'] as const;
export type VerificationMethod = (typeof VERIFICATION_METHODS)[number];

export const VERIFICATION_STATUSES = [
  'pending',
  'info_requested',
  'auto_approved',
  'approved',
  'rejected',
  'revoked',
] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const VERIFICATION_TABS = ['pending', 'auto', 'approved', 'rejected', 'all'] as const;
export type VerificationTab = (typeof VERIFICATION_TABS)[number];
export const DEFAULT_VERIFICATION_TAB: VerificationTab = 'pending';

export function parseVerificationTab(value: string | null | undefined): VerificationTab {
  return VERIFICATION_TABS.find((tab) => tab === value) ?? DEFAULT_VERIFICATION_TAB;
}

export function matchesVerificationTab(status: VerificationStatus, tab: VerificationTab) {
  switch (tab) {
    case 'pending':
      return status === 'pending' || status === 'info_requested';
    case 'auto':
      return status === 'auto_approved';
    case 'approved':
      return status === 'approved';
    case 'rejected':
      return status === 'rejected';
    case 'all':
      return true;
  }
}

// 도메인 이메일이 자동 승인되지 못한 이유 (정책의 5개 조건 중 걸린 것)
export type AutoApprovalBlock = 'freeMail' | 'domainMismatch' | 'duplicateDomain' | 'duplicateName';

export interface VerificationAttachment {
  id: string;
  name: string;
  kind: 'pdf' | 'image';
  /** 서명 URL (실제 신청만, 5분). 목업이거나 만들지 못하면 없음 */
  url?: string | null;
}

export interface VerificationRequest {
  id: string;
  applicantName: string;
  /** 소속 (회사명 · 에이전시명), 개인은 null */
  applicantOrg: string | null;
  applicantType: 'company' | 'manager';
  brandName: string;
  brandDomain: string | null;
  methods: VerificationMethod[];
  /** 신청자가 입력한 회사 이메일과 코드 확인 여부 (도메인 이메일 방법일 때) */
  email: string | null;
  isEmailCodeVerified: boolean;
  autoApprovalBlock: AutoApprovalBlock | null;
  /** 가입일 · 신청일 ("YYYY-MM-DD") */
  joinedOn: string;
  requestedOn: string;
  openJobCount: number;
  reportCount: number;
  attachments: VerificationAttachment[];
  status: VerificationStatus;
  /** 처리일 · 자동 승인일 ("YYYY-MM-DD") */
  decidedOn: string | null;
  /** 신청자에게 보이는 사유·요청 내용 (반려 · 추가 자료 요청 · 배지 취소) */
  message: string | null;
}

export type ChecklistItem = 'domain' | 'document' | 'duplicate';

// 확인 체크리스트: 신청에 해당하는 항목만 보이고, 승인하려면 보이는 항목을 모두 확인해야 한다.
export function checklistFor(request: VerificationRequest): ChecklistItem[] {
  const items: ChecklistItem[] = [];
  if (request.methods.includes('domainEmail')) items.push('domain');
  if (request.methods.includes('businessLicense') || request.methods.includes('other')) {
    items.push('document');
  }
  items.push('duplicate');
  return items;
}

export const VERIFICATION_MESSAGE_MAX = 500;

// 화면 퍼블리싱용 고정 "오늘" (렌더 중 Date.now() 를 쓰지 않는다)
export const ADMIN_MOCK_TODAY = '2026-12-06';

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}
