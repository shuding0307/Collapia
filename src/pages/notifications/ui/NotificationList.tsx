'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { NotificationItem, type AppNotification } from '@/entities/notification';
import { markAllNotificationsRead, markNotificationRead } from '@/features/mark-notification-read';
import { Link, usePathname, useRouter } from '@/shared/i18n';
import { Button, ButtonTabs, Card, EmptyState } from '@/shared/ui';

interface Props {
  notifications: AppNotification[];
}

type Filter = 'all' | 'unread';

// 알림 전체 목록: 전체 / 안 읽음 탭, 모두 읽음. 알림을 누르면 읽음 처리하고 이동한다.
export function NotificationList({ notifications }: Props) {
  const t = useTranslations('notifications');
  const [items, setItems] = useState(notifications);
  const [syncedItems, setSyncedItems] = useState(notifications);
  if (syncedItems !== notifications) {
    setSyncedItems(notifications);
    setItems(notifications);
  }
  const [filter, setFilter] = useState<Filter>('all');
  const [, startTransition] = useTransition();
  const pathname = usePathname();
  const router = useRouter();
  const unread = items.filter((item) => !item.isRead).length;
  const shown = filter === 'unread' ? items.filter((item) => !item.isRead) : items;

  // 알림이 가리키는 화면이 지금 화면이면 이동이 일어나지 않으니 새로고침해서 최신으로 보여 준다
  function read(id: string, link: string) {
    if (link.split(/[?#]/)[0] === pathname) router.refresh();
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, isRead: true } : item)));
    startTransition(async () => {
      await markNotificationRead(id);
    });
  }

  function readAll() {
    setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
    startTransition(async () => {
      await markAllNotificationsRead();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ButtonTabs
          label={t('tabs.label')}
          value={filter}
          onChange={setFilter}
          items={[
            { value: 'all', label: t('tabs.all'), count: items.length },
            { value: 'unread', label: t('tabs.unread'), count: unread },
          ]}
        />
        <Button size="sm" disabled={unread === 0} onClick={readAll}>
          {t('markAllRead')}
        </Button>
      </div>
      {shown.length === 0 ? (
        <EmptyState
          title={filter === 'unread' ? t('emptyUnread') : t('empty')}
          description={filter === 'unread' ? undefined : t('emptyDescription')}
        />
      ) : (
        <Card as="section" className="overflow-hidden p-0">
          <ul>
            {shown.map((item) => (
              <li key={item.id} className="border-b border-neutral-200 last:border-b-0">
                <Link
                  href={item.link}
                  onClick={() => read(item.id, item.link)}
                  className="block px-5 py-4 transition-colors hover:bg-neutral-50"
                >
                  <NotificationItem notification={item} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
