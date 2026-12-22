import 'server-only';

import type { DashboardRange } from '../model/dashboard';
import { listAdminFeedback } from './adminFeedback.server';
import { listAdminJobs } from './adminJobs.server';
import { listAdminReports } from './adminReports.server';
import { listAdminUsers } from './adminUsers.server';
import { listVerificationRequests } from './adminVerification.server';
import { buildAdminDashboard } from './getAdminDashboard.query';
import { readDashboardActions, readDashboardFlow, seoulToday } from './readAdminDashboard';

// DB 로 만든다. 관리자인지는 부르는 쪽이 먼저 확인한다.
// 처리할 일은 각 관리 화면과 같은 목록에서 만들어서 숫자가 서로 맞는다.
export async function getAdminDashboard(range: DashboardRange) {
  const [verifications, jobs, reports, feedback, users, flow, actions] = await Promise.all([
    listVerificationRequests(),
    listAdminJobs(),
    listAdminReports(),
    listAdminFeedback(),
    listAdminUsers(),
    readDashboardFlow(range),
    readDashboardActions(),
  ]);
  return buildAdminDashboard(range, {
    verifications,
    jobs,
    reports,
    feedback,
    users,
    today: seoulToday(),
    flow,
    actions,
  });
}
