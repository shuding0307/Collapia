import { daysBetween, type VerificationRequest } from '../model/verification';
import { needsReview, type AdminJob } from '../model/jobModeration';
import type { AdminFeedback } from '../model/feedback';
import type { AdminReport } from '../model/reports';
import { needsSuspensionReview, type AdminUser } from '../model/users';
import type {
  AdminActionLog,
  AdminDashboard,
  AdminTodo,
  DashboardFlow,
  DashboardRange,
} from '../model/dashboard';

// 인증 항목은 A2 목록에서 가져와 두 화면의 숫자가 맞게 한다.
function verificationTodos(requests: VerificationRequest[], today: string): AdminTodo[] {
  const waiting = requests
    .filter((item) => item.status === 'pending' || item.status === 'info_requested')
    .map<AdminTodo>((item) => ({
      id: `v-${item.id}`,
      kind: 'verification',
      name: item.applicantName,
      brand: item.brandName,
      href: '/admin/verifications',
      waitingDays: daysBetween(item.requestedOn, today),
    }));
  const auto = requests
    .filter((item) => item.status === 'auto_approved')
    .map<AdminTodo>((item) => ({
      id: `a-${item.id}`,
      kind: 'autoApproval',
      brand: item.brandName,
      href: '/admin/verifications?tab=auto',
    }));
  return [...waiting, ...auto];
}

// 검토가 필요한 공고는 A3 목록에서 가져온다.
function jobTodos(jobs: AdminJob[]): AdminTodo[] {
  return jobs.filter(needsReview).map<AdminTodo>((job) => ({
    id: `j-${job.id}`,
    kind: 'job',
    title: job.title,
    href: '/admin/jobs?tab=review',
  }));
}

// 처리할 신고·숨김 요청·분쟁은 A5 목록에서 가져온다.
function reportTodos(allReports: AdminReport[], today: string): AdminTodo[] {
  const reports = allReports.filter((report) => report.status === 'open');
  return reports.map<AdminTodo>((report) => {
    const href = '/admin/reports';
    if (report.targetType === 'review') {
      return { id: `r-${report.id}`, kind: 'hideRequest', target: report.reporter.name, href };
    }
    if (report.kind === 'dispute' && report.reason === 'unpaid') {
      return {
        id: `r-${report.id}`,
        kind: 'unpaid',
        brand: report.target.name,
        creator: report.reporter.name,
        href,
      };
    }
    return {
      id: `r-${report.id}`,
      kind: 'report',
      reason: report.reason,
      target: report.target.name,
      href,
      isNewToday: report.reportedOn === today,
    };
  });
}

// 새 의견은 A7 목록에서 센다.
function feedbackTodos(items: AdminFeedback[]): AdminTodo[] {
  const count = items.filter((item) => item.status === 'new').length;
  return count > 0 ? [{ id: 'f-new', kind: 'feedback', count, href: '/admin/feedback' }] : [];
}

// 경고가 쌓여 정지 검토가 필요한 회원은 A4 목록에서 가져온다.
function memberTodos(users: AdminUser[]): AdminTodo[] {
  const count = users.filter(needsSuspensionReview).length;
  return count > 0 ? [{ id: 'm-review', kind: 'member', count, href: '/admin/users' }] : [];
}

const TODO_ORDER: AdminTodo['kind'][] = [
  'verification',
  'autoApproval',
  'report',
  'hideRequest',
  'unpaid',
  'job',
  'feedback',
  'member',
];

export interface DashboardSource {
  verifications: VerificationRequest[];
  jobs: AdminJob[];
  reports: AdminReport[];
  feedback: AdminFeedback[];
  users: AdminUser[];
  /** 서울 기준 오늘 ("YYYY-MM-DD") */
  today: string;
  flow: DashboardFlow;
  actions: AdminActionLog[];
}

// 처리할 일 · 현황 카드는 각 관리 화면(A2~A5, A7)의 목록에서 만들어 두 화면의 숫자가 맞는다.
export function buildAdminDashboard(
  range: DashboardRange,
  source: DashboardSource,
): AdminDashboard {
  const fromJobs = jobTodos(source.jobs);
  const todos = [
    ...verificationTodos(source.verifications, source.today),
    ...fromJobs,
    ...memberTodos(source.users),
    ...reportTodos(source.reports, source.today),
    ...feedbackTodos(source.feedback),
  ].sort((a, b) => TODO_ORDER.indexOf(a.kind) - TODO_ORDER.indexOf(b.kind));
  const verifications = todos.filter((todo) => todo.kind === 'verification');
  const reports = todos.filter((todo) => todo.kind === 'report');
  return {
    range,
    summary: {
      pendingVerifications: verifications.length,
      oldestVerificationDays: verifications.length
        ? Math.max(...verifications.map((todo) => todo.waitingDays ?? 0))
        : null,
      unhandledReports: reports.length,
      newReportsToday: reports.filter((todo) => todo.isNewToday).length,
      jobsToReview: fromJobs.length,
      openJobs: source.jobs.filter((job) => job.status === 'open').length,
      draftJobs: source.jobs.filter((job) => job.status === 'draft').length,
    },
    todos,
    flow: source.flow,
    actions: source.actions,
  };
}
