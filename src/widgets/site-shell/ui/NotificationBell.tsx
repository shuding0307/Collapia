'use client';

import { Bell } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState, useTransition } from 'react';

import { NotificationItem, type AppNotification } from '@/entities/notification';
import { markAllNotificationsRead, markNotificationRead } from '@/features/mark-notification-read';
import { listRecentNotifications, useNewNotifications } from '@/features/receive-notifications';
import { Link, usePathname, useRouter } from '@/shared/i18n';

interface Props {
  /** 안 읽은 알림 수 (서버가 페이지를 그릴 때 센 값) */
  unreadCount: number;
  /** 로그인한 사람 id (실시간 새 알림 구독) */
  viewerId: string;
}

// 헤더 알림 종: 안 읽은 수 배지 + 최근 알림 드롭다운. 알림을 누르면 읽음 처리하고 해당 화면으로 이동한다 (spec/notifications.md).
// 페이지마다 배지 수만 받고, 최근 알림 목록은 종을 열 때 읽는다. 새 알림은 실시간으로 수를 올리고 (열어 둔 목록이면) 맨 위에 붙인다.
export function NotificationBell({ unreadCount, viewerId }: Props) {
  const t = useTranslations('notifications');
  const [unread, setUnread] = useState(unreadCount);
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, startLoading] = useTransition();
  const [, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const pathname = usePathname();
  const router = useRouter();

  useNewNotifications(viewerId, (notification) => {
    setItems((prev) => {
      if (prev?.some((item) => item.id === notification.id)) return prev;
      return prev ? [notification, ...prev] : prev;
    });
    if (!notification.isRead) setUnread((count) => count + 1);
  });

  function toggle() {
    const next = !isOpen;
    setIsOpen(next);
    if (!next) return;
    startLoading(async () => {
      setItems(await listRecentNotifications());
    });
  }

  useEffect(() => {
    if (!isOpen) return;
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsOpen(false);
    }
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // 알림이 가리키는 화면이 지금 화면이면 이동이 일어나지 않으니 새로고침해서 최신으로 보여 준다
  function read(id: string, link: string) {
    setIsOpen(false);
    if (link.split(/[?#]/)[0] === pathname) router.refresh();
    if (items?.some((item) => item.id === id && !item.isRead)) {
      setUnread((count) => Math.max(0, count - 1));
    }
    setItems((prev) =>
      prev ? prev.map((item) => (item.id === id ? { ...item, isRead: true } : item)) : prev,
    );
    startTransition(async () => {
      await markNotificationRead(id);
    });
  }

  function readAll() {
    setUnread(0);
    setItems((prev) => (prev ? prev.map((item) => ({ ...item, isRead: true })) : prev));
    startTransition(async () => {
      await markAllNotificationsRead();
    });
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={unread > 0 ? t('bellLabelUnread', { count: unread }) : t('bellLabel')}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={toggle}
        className="relative flex size-9 items-center justify-center rounded-full text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Bell aria-hidden size={18} strokeWidth={1.5} />
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute top-0.5 right-0.5 flex min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] leading-4 font-medium text-neutral-0 tabular-nums"
          >
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {isOpen && (
        <div
          id={panelId}
          className="fixed inset-x-4 top-16 z-40 rounded-card border border-neutral-200 bg-neutral-0 md:absolute md:inset-x-auto md:top-full md:right-0 md:mt-2 md:w-88"
        >
          <div className="flex items-center justify-between gap-2 border-b border-neutral-200 px-4 py-3">
            <p className="text-sm font-medium text-neutral-900">{t('title')}</p>
            <button
              type="button"
              disabled={unread === 0}
              onClick={readAll}
              className="text-xs text-neutral-600 underline underline-offset-4 hover:text-neutral-900 disabled:no-underline disabled:opacity-50"
            >
              {t('markAllRead')}
            </button>
          </div>
          {items === null || (isLoading && items.length === 0) ? (
            <p role="status" className="px-4 py-8 text-center text-sm text-neutral-500">
              {t('loading')}
            </p>
          ) : items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-neutral-500">{t('empty')}</p>
          ) : (
            <ul className="max-h-96 overflow-y-auto p-1.5">
              {items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.link}
                    onClick={() => read(item.id, item.link)}
                    className="block rounded-md px-2.5 py-2.5 transition-colors hover:bg-neutral-100"
                  >
                    <NotificationItem notification={item} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-neutral-200 p-1.5">
            <Link
              href="/me/notifications"
              onClick={() => setIsOpen(false)}
              className="block rounded-md px-2.5 py-2 text-center text-sm text-neutral-900 transition-colors hover:bg-neutral-100"
            >
              {t('viewAll')}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
