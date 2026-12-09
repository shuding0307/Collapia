import 'server-only';

import { isUuid } from '@/shared/lib';

import type { DashboardRange } from '../model/dashboard';
import { listAdminFeedback } from './adminFeedback.server';
import { listAdminJobs } from './adminJobs.server';
import { listAdminReports } from './adminReports.server';
import { listAdminUsers } from './adminUsers.server';
import { listVerificationRequests } from './adminVerification.server';
import { buildAdminDashboard, getAdminDashboard as getMock } from './getAdminDashboard.query';
import { readDashboardActions, readDashboardFlow, seoulToday } from './readAdminDashboard';

// 실제 관리자 계정(uuid)은 DB 로, 미리보기 역할은 목업으로 만든다. 관리자인지는 부르는 쪽이 먼저 확인한다.
// 처리할 일은 각 관리 화면과 같은 목록에서 만들어서 숫자가 서로 맞는다.
export async function getAdminDashboard(viewerId: string, range: DashboardRange) {
  if (!isUuid(viewerId)) return getMock(range);
  const [verifications, jobs, reports, feedback, users, flow, actions] = await Promise.all([
    listVerificationRequests(viewerId),
    listAdminJobs(viewerId),
    listAdminReports(viewerId),
    listAdminFeedback(viewerId),
    listAdminUsers(viewerId),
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
