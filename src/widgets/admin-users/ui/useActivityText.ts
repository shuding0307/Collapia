import { useTranslations } from 'next-intl';

import type { AdminUser } from '@/entities/admin';

// 활동 요약 ("공고 2 · 신고받음 1"): 0 이 아닌 항목만 잇는다.
export function useActivityText() {
  const t = useTranslations('adminUsers.activity');
  return (activity: AdminUser['activity']) => {
    const parts = (
      [
        ['jobs', activity.jobs],
        ['drafts', activity.drafts],
        ['applications', activity.applications],
        ['selections', activity.selections],
        ['chatRooms', activity.chatRooms],
        ['reportsReceived', activity.reportsReceived],
      ] as const
    )
      .filter(([, count]) => count > 0)
      .map(([key, count]) => t(key, { count }));
    return parts.length > 0 ? parts.join(' · ') : '-';
  };
}
