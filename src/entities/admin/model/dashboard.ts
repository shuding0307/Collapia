import type { ReportReason } from './reports';

// A1 관리자 대시보드: 오늘 처리할 일, 현황 카드, 기간별 흐름, 최근 관리자 처리 기록 (spec/admin.md A1)
export const DASHBOARD_RANGES = ['today', '7d', '30d'] as const;
export type DashboardRange = (typeof DASHBOARD_RANGES)[number];
export const DEFAULT_DASHBOARD_RANGE: DashboardRange = '7d';

export function parseDashboardRange(value: string | undefined): DashboardRange {
  return DASHBOARD_RANGES.find((range) => range === value) ?? DEFAULT_DASHBOARD_RANGE;
}

// 처리할 일은 종류마다 문장 재료가 달라서 합집합 타입으로 둔다. 문장은 화면에서 메시지로 만든다.
export type AdminTodo = {
  id: string;
  href: string;
  /** 인증 · 신고 현황 카드의 "가장 오래된 요청 N일 전" 계산용 */
  waitingDays?: number;
  isNewToday?: boolean;
} & (
  | { kind: 'verification'; name: string; brand: string }
  | { kind: 'autoApproval'; brand: string }
  | { kind: 'report'; reason: ReportReason; target: string }
  | { kind: 'hideRequest'; target: string }
  | { kind: 'unpaid'; brand: string; creator: string }
  | { kind: 'feedback'; count: number }
  | { kind: 'job'; title: string }
  | { kind: 'member'; count: number }
);

// 목록 오른쪽 칩 (PNG: 인증 · 신고 · 공고 · 회원, 의견은 A7)
export type AdminTodoArea = 'verification' | 'report' | 'job' | 'member' | 'feedback';

export function todoArea(todo: AdminTodo): AdminTodoArea {
  switch (todo.kind) {
    case 'verification':
    case 'autoApproval':
      return 'verification';
    case 'report':
    case 'hideRequest':
    case 'unpaid':
      return 'report';
    case 'feedback':
      return 'feedback';
    case 'job':
      return 'job';
    case 'member':
      return 'member';
  }
}

export interface DashboardSummary {
  pendingVerifications: number;
  oldestVerificationDays: number | null;
  unhandledReports: number;
  newReportsToday: number;
  jobsToReview: number;
  openJobs: number;
  draftJobs: number;
}

export interface DashboardFlow {
  signups: { total: number; creator: number; company: number; manager: number };
  newJobs: number;
  newApplications: number;
  selections: number;
  openChatRooms: number;
}

// 사유는 신고 사유(목업)나 관리자가 적은 메모(실제 처리 기록) 중 하나다.
export type AdminActionLog = { id: string; at: string } & (
  | { kind: 'warn'; target: string; reason?: ReportReason; note?: string }
  | { kind: 'suspend'; target: string; reason?: 'spam'; note?: string }
  | {
      kind: 'approveVerification';
      target: string;
      method: 'domainEmail' | 'businessLicense' | 'other';
    }
);

export interface AdminDashboard {
  range: DashboardRange;
  summary: DashboardSummary;
  todos: AdminTodo[];
  flow: DashboardFlow;
  actions: AdminActionLog[];
}
