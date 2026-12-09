import 'server-only';

import { isUuid } from '@/shared/lib';

import { ADMIN_MOCK_TODAY } from '../model/verification';
import type { StatsQuery } from '../model/stats';
import { getAdminStats as getMock } from './getAdminStats.query';
import { readAdminStats } from './readAdminStats';
import { seoulToday } from './readAdminDashboard';

// 실제 관리자 계정(uuid)은 DB 로 집계하고, 미리보기 역할은 목업을 쓴다. 관리자인지는 부르는 쪽이 먼저 확인한다.
export function getAdminStats(viewerId: string, query: StatsQuery) {
  return isUuid(viewerId) ? readAdminStats(query) : getMock(query);
}

// 기간의 기준이 되는 "오늘": 실제는 서울 기준 오늘, 목업은 목업 날짜
export function adminStatsToday(viewerId: string) {
  return isUuid(viewerId) ? seoulToday() : ADMIN_MOCK_TODAY;
}
