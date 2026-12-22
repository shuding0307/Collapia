import 'server-only';

import type { StatsQuery } from '../model/stats';
import { readAdminStats } from './readAdminStats';
import { seoulToday } from './readAdminDashboard';

// DB 로 집계한다. 관리자인지는 부르는 쪽이 먼저 확인한다.
export function getAdminStats(query: StatsQuery) {
  return readAdminStats(query);
}

// 기간의 기준이 되는 "오늘" (서울 기준)
export function adminStatsToday() {
  return seoulToday();
}
