import { ADMIN_MOCK_TODAY, daysBetween } from '../model/verification';
import { needsReview } from '../model/jobModeration';
import { listAdminFeedback } from './listAdminFeedback.query';
import { listAdminReports } from './listAdminReports.query';
import { needsSuspensionReview } from '../model/users';
import { listAdminUsers } from './listAdminUsers.query';
import { listAdminJobs } from './listAdminJobs.query';
import { listVerificationRequests } from './listVerificationRequests.query';
import type {
  AdminActionLog,
  AdminDashboard,
  AdminTodo,
  DashboardFlow,
  DashboardRange,
} from '../model/dashboard';

// TODO(6단계): 인증·신고·공고 테이블 집계와 admin_audit_logs 로 바꾼다. 지금은 화면 퍼블리싱용 목업이다.

const FLOWS: Record<DashboardRange, DashboardFlow> = {
  today: {
    signups: { total: 6, creator: 5, company: 1, manager: 0 },
    newJobs: 2,
    newApplications: 19,
    selections: 3,
    openChatRooms: 88,
  },
  '7d': {
    signups: { total: 37, creator: 31, company: 4, manager: 2 },
    newJobs: 9,
    newApplications: 126,
    selections: 14,
    openChatRooms: 88,
  },
  '30d': {
    signups: { total: 142, creator: 118, company: 16, manager: 8 },
    newJobs: 41,
    newApplications: 603,
    selections: 57,
    openChatRooms: 88,
  },
};

const ACTIONS: AdminActionLog[] = [
  {
    id: 'l-1',
    at: '2026-12-04T14:10:00+09:00',
    kind: 'warn',
    target: 'Mark Lee',
    reason: 'externalContact',
  },
  {
    id: 'l-2',
    at: '2026-12-04T11:02:00+09:00',
    kind: 'suspend',
    target: 'spam_user01',
    reason: 'spam',
  },
  {
    id: 'l-3',
    at: '2026-12-03T18:45:00+09:00',
    kind: 'approveVerification',
    target: '글로우랩',
    method: 'businessLicense',
  },
];

// 인증 항목은 A2 목록에서 가져와 두 화면의 숫자가 맞게 한다.
async function verificationTodos(): Promise<AdminTodo[]> {
  const requests = await listVerificationRequests();
  const waiting = requests
    .filter((item) => item.status === 'pending' || item.status === 'info_requested')
    .map<AdminTodo>((item) => ({
      id: `v-${item.id}`,
      kind: 'verification',
      name: item.applicantName,
      brand: item.brandName,
      href: '/admin/verifications',
      waitingDays: daysBetween(item.requestedOn, ADMIN_MOCK_TODAY),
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
async function jobTodos(): Promise<AdminTodo[]> {
  const jobs = await listAdminJobs();
  return jobs.filter(needsReview).map<AdminTodo>((job) => ({
    id: `j-${job.id}`,
    kind: 'job',
    title: job.title,
    href: '/admin/jobs?tab=review',
  }));
}

// 처리할 신고·숨김 요청·분쟁은 A5 목록에서 가져온다.
async function reportTodos(): Promise<AdminTodo[]> {
  const reports = (await listAdminReports()).filter((report) => report.status === 'open');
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
      isNewToday: report.reportedOn === ADMIN_MOCK_TODAY,
    };
  });
}

// 새 의견은 A7 목록에서 센다.
async function feedbackTodos(): Promise<AdminTodo[]> {
  const count = (await listAdminFeedback()).filter((item) => item.status === 'new').length;
  return count > 0 ? [{ id: 'f-new', kind: 'feedback', count, href: '/admin/feedback' }] : [];
}

// 경고가 쌓여 정지 검토가 필요한 회원은 A4 목록에서 가져온다.
async function memberTodos(): Promise<AdminTodo[]> {
  const users = await listAdminUsers();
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

export async function getAdminDashboard(range: DashboardRange): Promise<AdminDashboard> {
  const [fromVerifications, fromJobs, fromMembers, fromReports, fromFeedback, jobs] =
    await Promise.all([
      verificationTodos(),
      jobTodos(),
      memberTodos(),
      reportTodos(),
      feedbackTodos(),
      listAdminJobs(),
    ]);
  const todos = [
    ...fromVerifications,
    ...fromJobs,
    ...fromMembers,
    ...fromReports,
    ...fromFeedback,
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
      openJobs: jobs.filter((job) => job.status === 'open').length,
      draftJobs: jobs.filter((job) => job.status === 'draft').length,
    },
    todos,
    flow: FLOWS[range],
    actions: ACTIONS,
  };
}
