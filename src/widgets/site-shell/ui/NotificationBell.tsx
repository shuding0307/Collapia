'use client';

import { Bell } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState, useTransition } from 'react';

import { NotificationItem, type AppNotification } from '@/entities/notification';
import { markAllNotificationsRead, markNotificationRead } from '@/features/mark-notification-read';
import { useNewNotifications } from '@/features/receive-notifications';
import { Link } from '@/shared/i18n';

interface Props {
  notifications: AppNotification[];
  /** 로그인한 사람 id (실시간 새 알림 구독) */
  viewerId: string;
}

const PREVIEW_COUNT = 6;

// 헤더 알림 종: 안 읽은 수 배지 + 최근 알림 드롭다운. 알림을 누르면 읽음 처리하고 해당 화면으로 이동한다 (spec/notifications.md).
// 새 알림은 실시간으로 맨 위에 붙는다.
export function NotificationBell({ notifications, viewerId }: Props) {
  const t = useTranslations('notifications');
  const [items, setItems] = useState(notifications);
  const [isOpen, setIsOpen] = useState(false);
  const [, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const unread = items.filter((item) => !item.isRead).length;

  useNewNotifications(viewerId, (notification) => {
    setItems((prev) =>
      prev.some((item) => item.id === notification.id) ? prev : [notification, ...prev],
    );
  });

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

  function read(id: string) {
    setIsOpen(false);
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
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={unread > 0 ? t('bellLabelUnread', { count: unread }) : t('bellLabel')}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((prev) => !prev)}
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
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-neutral-500">{t('empty')}</p>
          ) : (
            <ul className="max-h-96 overflow-y-auto p-1.5">
              {items.slice(0, PREVIEW_COUNT).map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.link}
                    onClick={() => read(item.id)}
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
