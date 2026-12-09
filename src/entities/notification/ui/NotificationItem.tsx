import { useLocale, useTranslations } from 'next-intl';

import { cn } from '@/shared/lib';

import type { AppNotification } from '../model/types';

interface Props {
  notification: AppNotification;
  /** 링크 요소를 위에서 감싸 준다 (드롭다운과 목록이 이동·읽음 처리 방식을 따로 정한다) */
  className?: string;
}

// 알림 한 줄: 안 읽은 점, 문구, 시각. 문구는 이벤트 종류별로 messages 에 있다.
export function NotificationItem({ notification, className }: Props) {
  const t = useTranslations('notifications.types');
  const locale = useLocale();
  const date = new Intl.DateTimeFormat(locale, {
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Seoul',
  }).format(new Date(`${notification.createdAt}:00+09:00`));
  const { brand = '', job = '', name = '', note = '' } = notification.params;

  return (
    <span className={cn('flex items-start gap-3', className)}>
      <span
        aria-hidden
        className={cn(
          'mt-1.5 size-2 shrink-0 rounded-full',
          notification.isRead ? 'bg-transparent' : 'bg-accent',
        )}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          className={cn(
            'text-sm',
            notification.isRead ? 'text-neutral-600' : 'font-medium text-neutral-900',
          )}
        >
          {t(notification.type, { brand, job, name, note })}
        </span>
        <span className="text-xs text-neutral-500 tabular-nums">
          {notification.isRead ? '' : <span className="sr-only">{t('unread')} </span>}
          {date}
        </span>
      </span>
    </span>
  );
}
