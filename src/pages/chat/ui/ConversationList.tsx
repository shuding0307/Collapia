import { getTranslations } from 'next-intl/server';

import {
  CHAT_TABS,
  ConversationListItem,
  type ChatSide,
  type ChatTab,
  type ConversationSummary,
} from '@/entities/chat';
import { Card, EmptyState, LinkTabs } from '@/shared/ui';

interface Props {
  conversations: ConversationSummary[];
  viewerSide: ChatSide;
  tab: ChatTab;
  activeId: string | null;
  /** 요청 대화의 닫히는 날 ("YYYY-MM-DD"), 방 id 별 */
  requestExpiry: Record<string, string>;
  /** 지금 ("YYYY-MM-DDTHH:mm") */
  now: string;
}

export function filterByTab(conversations: ConversationSummary[], tab: ChatTab) {
  if (tab === 'unread') return conversations.filter((item) => item.unread > 0);
  if (tab === 'requests') return conversations.filter((item) => item.status === 'requested');
  return conversations;
}

function tabHref(activeId: string | null, tab: ChatTab) {
  const base = activeId ? `/messages/${activeId}` : '/messages';
  return tab === 'all' ? base : `${base}?tab=${tab}`;
}

// 대화 목록 (전체 · 안 읽음 · 대화 요청 탭). 크리에이터는 브랜드, 회사·매니저는 크리에이터가 상대다.
export async function ConversationList({
  conversations,
  viewerSide,
  tab,
  activeId,
  requestExpiry,
  now,
}: Props) {
  const t = await getTranslations('chat.list');
  const visible = filterByTab(conversations, tab);
  const counts: Record<ChatTab, number> = {
    all: conversations.length,
    unread: conversations.filter((item) => item.unread > 0).length,
    requests: conversations.filter((item) => item.status === 'requested').length,
  };
  // 매니저처럼 브랜드를 여러 곳 맡은 사람만 크리에이터 이름 옆에 브랜드 이름이 필요하다.
  const showBrandName = new Set(conversations.map((item) => item.brand.id)).size > 1;

  return (
    <Card as="section" aria-label={t('label')} className="flex flex-col gap-0 overflow-hidden p-0">
      <div className="flex flex-col gap-3 border-b border-neutral-200 p-4">
        <h1 className="text-lg font-semibold text-neutral-900">{t('title')}</h1>
        <LinkTabs
          variant="pill"
          label={t('tabs.label')}
          activeHref={tabHref(activeId, tab)}
          items={CHAT_TABS.map((value) => ({
            href: tabHref(activeId, value),
            label: t(`tabs.${value}`),
            count: counts[value],
          }))}
        />
      </div>
      {visible.length > 0 ? (
        <ul className="divide-y divide-neutral-200">
          {visible.map((conversation) => (
            <li key={conversation.id}>
              <ConversationListItem
                conversation={conversation}
                viewerSide={viewerSide}
                isActive={conversation.id === activeId}
                showBrandName={showBrandName}
                requestExpiresOn={requestExpiry[conversation.id] ?? null}
                now={now}
              />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={t(`empty.${tab}`)} />
      )}
    </Card>
  );
}
