import { useLocale, useTranslations } from 'next-intl';

import { Link } from '@/shared/i18n';
import { Avatar, Badge, Tag } from '@/shared/ui';
import { cn } from '@/shared/lib';

import { daysUntil } from '../lib/dates';
import { formatListTime } from '../lib/formatChatTime';
import type { ChatSide, ConversationSummary } from '../model/types';

interface Props {
  conversation: ConversationSummary;
  viewerSide: ChatSide;
  isActive: boolean;
  /** 한 사람이 브랜드를 여러 곳 맡았으면 크리에이터 이름 옆에 브랜드 이름을 붙인다 */
  showBrandName: boolean;
  /** 채팅 요청이면 닫히는 날 ("YYYY-MM-DD") */
  requestExpiresOn: string | null;
  /** 지금 ("YYYY-MM-DDTHH:mm"). 렌더 중에 시계를 읽지 않도록 서버가 정해 넘긴다 */
  now: string;
}

// 대화 목록 한 줄: 상대 이름·마지막 메시지(보낸 사람)·시간·진행 중 공고 수·안 읽음. 크리에이터는 브랜드, 브랜드 쪽은 크리에이터가 상대다.
export function ConversationListItem({
  conversation,
  viewerSide,
  isActive,
  showBrandName,
  requestExpiresOn,
  now,
}: Props) {
  const t = useTranslations('chat.list');
  const locale = useLocale();
  const counterpart =
    viewerSide === 'creator' ? conversation.brand.name : conversation.creator.name;
  const title =
    viewerSide === 'brand' && showBrandName
      ? `${counterpart} · ${conversation.brand.name}`
      : counterpart;
  const last = conversation.last;

  return (
    <Link
      href={`/messages/${conversation.id}`}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'flex gap-3 px-4 py-4 transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent',
        isActive && 'bg-neutral-100 hover:bg-neutral-100',
      )}
    >
      <Avatar name={counterpart} shape={viewerSide === 'creator' ? 'square' : 'circle'} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate text-sm font-semibold text-neutral-900">{title}</span>
          {last && (
            <span className="shrink-0 text-xs text-neutral-500 tabular-nums">
              {formatListTime(last.at, locale, t('yesterday'), now)}
            </span>
          )}
        </div>
        <p className="truncate text-sm text-neutral-600">
          {last
            ? `${last.senderName}: ${last.text || t('files', { count: last.fileCount ?? 0 })}`
            : t('noMessages')}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          {conversation.status === 'requested' && (
            <Badge>
              {requestExpiresOn
                ? t('requestDays', { days: daysUntil(requestExpiresOn, now) })
                : t('request')}
            </Badge>
          )}
          {conversation.openJobCount > 0 && (
            <Tag>{t('openJobs', { count: conversation.openJobCount })}</Tag>
          )}
          {conversation.unread > 0 && (
            <span
              aria-label={t('unread', { count: conversation.unread })}
              className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-medium text-neutral-0 tabular-nums"
            >
              {conversation.unread}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
