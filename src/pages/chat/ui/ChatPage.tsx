import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import {
  CHAT_MOCK_NOW,
  CHAT_TABS,
  chatViewerFrom,
  toSeoulMinute,
  type ChatTab,
} from '@/entities/chat';
import { getConversation, listConversations } from '@/entities/chat/server';
import { getBrandIdentity } from '@/entities/collaboration/server';
import { getViewer } from '@/entities/viewer';
import { ConversationListRefresher } from '@/features/receive-messages';
import { redirect, type Locale } from '@/shared/i18n';
import { isUuid, loginHref } from '@/shared/lib';
import { PageContainer } from '@/shared/ui';
import { ChatRoom } from '@/widgets/chat-room';

import { ConversationList } from './ConversationList';

interface Props {
  params: Promise<{ locale: string; id?: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseTab(value: string | string[] | undefined): ChatTab {
  const raw = Array.isArray(value) ? value[0] : value;
  return CHAT_TABS.find((tab) => tab === raw) ?? 'all';
}

// 11 채팅. PC 는 목록 · 대화 · 오른쪽 패널을 한 화면에, 모바일은 목록 → 대화 두 단계 (spec/mobile.md).
// params · searchParams · 쿠키를 읽으므로 호출하는 쪽의 <Suspense> 안에서 쓴다.
export async function ChatPage({ params, searchParams }: Props) {
  const [{ locale, id }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale as Locale);
  const typedLocale = locale as Locale;

  const viewer = await getViewer();
  if (!viewer) redirect({ href: loginHref('/messages'), locale: typedLocale });
  const context = viewer ? chatViewerFrom(viewer) : null;
  if (!context) redirect({ href: '/', locale: typedLocale });
  if (!context) return null;

  const [t, conversations, active] = await Promise.all([
    getTranslations('chat'),
    listConversations(context),
    id ? getConversation(id, context) : null,
  ]);
  if (id && !active) notFound();
  // 실제 계정은 서울 지금, 미리보기 역할은 목업 기준 시각. 쿠키를 읽은 뒤라 요청 시점에 정해진다.
  const now = isUuid(context.viewerId) ? toSeoulMinute() : CHAT_MOCK_NOW;
  const hasIdentity = active ? (await getBrandIdentity(active.brand.slug)) !== null : false;

  const requestExpiry: Record<string, string> = {};
  if (active?.request) requestExpiry[active.id] = active.request.expiresOn;
  // 목록의 요청 만료일은 상세에서만 알 수 있어서, 요청 대화는 하나씩 불러온다.
  await Promise.all(
    conversations
      .filter((item) => item.status === 'requested' && !requestExpiry[item.id])
      .map(async (item) => {
        const detail = await getConversation(item.id, context);
        if (detail?.request) requestExpiry[item.id] = detail.request.expiresOn;
      }),
  );

  return (
    <PageContainer className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[20rem_minmax(0,1fr)]">
      <ConversationListRefresher enabled={isUuid(context.viewerId)} />
      <div className={id ? 'hidden md:block' : undefined}>
        <ConversationList
          conversations={conversations}
          viewerSide={context.side}
          tab={parseTab(query.tab)}
          activeId={id ?? null}
          requestExpiry={requestExpiry}
          now={now}
        />
      </div>
      {active ? (
        <ChatRoom
          key={active.id}
          conversation={active}
          viewerSide={context.side}
          brandHasIdentity={hasIdentity}
          now={now}
        />
      ) : (
        <div className="hidden items-center justify-center rounded-card border border-dashed border-neutral-300 p-10 text-sm text-neutral-500 md:flex">
          {t('room.select')}
        </div>
      )}
    </PageContainer>
  );
}
