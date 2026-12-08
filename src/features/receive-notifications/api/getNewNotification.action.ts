'use server';

import type { AppNotification } from '@/entities/notification';
import { getNotification } from '@/entities/notification/server';
import { getViewer } from '@/entities/viewer';

// 실시간으로 알게 된 새 알림을 화면용으로 읽는다 (문구에 넣을 이름 포함). 본인 알림만.
export async function getNewNotification(id: string): Promise<AppNotification | null> {
  const viewer = await getViewer();
  if (!viewer) return null;
  return getNotification(id, viewer.id);
}
