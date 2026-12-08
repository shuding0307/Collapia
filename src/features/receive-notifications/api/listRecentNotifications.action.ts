'use server';

import type { AppNotification } from '@/entities/notification';
import { listNotifications } from '@/entities/notification/server';
import { getViewer } from '@/entities/viewer';

// 헤더 종 드롭다운에 보여줄 최근 알림 수
const BELL_LIMIT = 6;

// 헤더 종을 열 때 최근 알림을 읽는다 (페이지마다 목록을 읽지 않도록 배지 수만 먼저 받는다). 본인 알림만.
export async function listRecentNotifications(): Promise<AppNotification[]> {
  const viewer = await getViewer();
  if (!viewer || viewer.role === 'admin') return [];
  return listNotifications(viewer.id, BELL_LIMIT);
}
