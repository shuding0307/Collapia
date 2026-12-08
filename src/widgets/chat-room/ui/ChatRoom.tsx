'use client';

import { ArrowLeft, EllipsisVertical, TriangleAlert } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

import {
  CHAT_MOCK_NOW,
  formatDayLabel,
  MessageItem,
  toSeoulMinute,
  type ApplicationStatus,
  type ChatMessage,
  type ChatSide,
  type ConversationDetail,
  type JobThread,
} from '@/entities/chat';
import { RoomSafetyActions } from '@/features/block-conversation';
import { markConversationRead } from '@/features/mark-conversation-read';
import { useRoomMessages } from '@/features/receive-messages';
import { useBrandIdentityGate } from '@/features/register-brand-identity';
import { ReportButton } from '@/features/report-content';
import { ChatRequestBar } from '@/features/respond-chat-request';
import { MessageComposer } from '@/features/send-message';
import { TranslateMessage } from '@/features/translate-message';
import { Link } from '@/shared/i18n';
import { isUuid } from '@/shared/lib';
import { BottomSheet, Button, buttonStyles, Card, EmptyState, Notice } from '@/shared/ui';

import { JobThreadList } from './JobThreadList';
import { RoomSidePanel } from './RoomSidePanel';

interface Props {
  conversation: ConversationDetail;
  viewerSide: ChatSide;
  /** 이 브랜드가 신원정보를 등록했는지 (선정에 필요) */
  brandHasIdentity: boolean;
  /** 지금 ("YYYY-MM-DDTHH:mm"). 서버가 정해 넘긴다 */
  now: string;
}

// 11 대화 화면: 헤더, 안내, 메시지, 입력, (PC) 오른쪽 패널. 보낸 메시지·상태 변경·차단은 이 화면의 상태에서 바로 바뀐다 (목업: 새로고침하면 처음으로).
export function ChatRoom({ conversation, viewerSide, brandHasIdentity, now }: Props) {
  const t = useTranslations('chat');
  const locale = useLocale();
  const isCreatorView = viewerSide === 'creator';
  const counterpartName = isCreatorView ? conversation.brand.name : conversation.creator.name;
  const counterpartHref = isCreatorView
    ? `/brands/${conversation.brand.slug}`
    : `/creators/${conversation.creator.handle}`;

  const [messages, setMessages] = useState<ChatMessage[]>(conversation.messages);
  const [jobs, setJobs] = useState<JobThread[]>(conversation.jobs);
  const [status, setStatus] = useState<'open' | 'requested' | 'declined'>(conversation.status);
  const [blockedBy, setBlockedBy] = useState<ChatSide | null>(conversation.blockedBy);
  const [translated, setTranslated] = useState<Record<string, string>>({});
  const [isJobsOpen, setIsJobsOpen] = useState(false);
  const gate = useBrandIdentityGate({
    orgSlug: conversation.brand.slug,
    orgName: conversation.brand.name,
    initialRegistered: brandHasIdentity,
  });
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  // 새 메시지 추가. 내가 보낸 메시지는 보내기 결과와 실시간 수신 양쪽으로 올 수 있어 id 로 한 번만 넣는다.
  function addMessage(message: ChatMessage) {
    setMessages((current) =>
      current.some((item) => item.id === message.id) ? current : [...current, message],
    );
  }
  useRoomMessages(conversation.id, addMessage);

  // 연 방과 새로 보낸·받은 메시지를 읽음으로
  useEffect(() => {
    void markConversationRead(conversation.id);
  }, [conversation.id, messages.length]);

  useEffect(() => {
    const element = scroller.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages.length]);

  function handleStatusChanged(thread: JobThread, next: ApplicationStatus) {
    setJobs((current) =>
      current.map((job) => (job.id === thread.id ? { ...job, status: next } : job)),
    );
    const from = thread.status === 'offered' ? 'applied' : thread.status;
    setMessages((current) => [
      ...current,
      {
        kind: 'system',
        id: `s-${thread.id}-${next}`,
        at: isUuid(conversation.id) ? toSeoulMinute() : CHAT_MOCK_NOW,
        event: 'status_changed',
        jobId: thread.jobId,
        jobTitle: thread.jobTitle,
        from,
        to: next,
      },
    ]);
  }

  if (status === 'declined') {
    return (
      <Card className="flex flex-col items-center gap-3 p-8 text-center">
        <EmptyState title={t('request.declined')} />
        <Link href="/messages" className={buttonStyles()}>
          {t('request.backToList')}
        </Link>
      </Card>
    );
  }

  const lockedReason =
    blockedBy === viewerSide
      ? t('locked.blockedByMe')
      : blockedBy
        ? t('locked.blockedByThem')
        : status === 'requested'
          ? t('locked.requested')
          : undefined;

  // 날짜가 바뀌는 첫 메시지 앞에 날짜 구분선을 넣는다.
  const dayStarts = new Set(
    messages
      .filter(
        (message, index) =>
          index === 0 || messages[index - 1]?.at.slice(0, 10) !== message.at.slice(0, 10),
      )
      .map((message) => message.id),
  );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[minmax(0,1fr)_18rem]">
      <section
        aria-label={t('room.label', { name: counterpartName })}
        className="flex h-[calc(100dvh-9.5rem)] min-h-96 flex-col overflow-hidden rounded-card border border-neutral-200 bg-neutral-0 md:h-[calc(100dvh-8rem)]"
      >
        <header className="flex items-start gap-2 border-b border-neutral-200 px-4 py-3">
          <Link
            href="/messages"
            aria-label={t('room.back')}
            className="mt-0.5 rounded-md p-1 text-neutral-600 hover:bg-neutral-100 md:hidden"
          >
            <ArrowLeft aria-hidden size={18} strokeWidth={1.5} />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h1 className="truncate text-base font-semibold text-neutral-900">
              {isCreatorView ? counterpartName : `${counterpartName} · ${conversation.brand.name}`}
            </h1>
            <button
              type="button"
              onClick={() => setIsJobsOpen(true)}
              className="w-fit text-sm text-neutral-600 underline underline-offset-2 md:hidden"
            >
              {t('room.openJobs', { count: jobs.length })}
            </button>
          </div>
          <Button
            variant="ghost"
            size="sm"
            aria-label={t('room.menu')}
            onClick={() => setIsMenuOpen(true)}
            className="px-2 md:hidden"
          >
            <EllipsisVertical aria-hidden size={18} strokeWidth={1.5} />
          </Button>
        </header>

        {isCreatorView && !conversation.brand.isVerified ? (
          <p className="flex items-start gap-2 border-b border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-900">
            <TriangleAlert
              aria-hidden
              size={16}
              strokeWidth={1.5}
              className="mt-0.5 shrink-0 text-warning"
            />
            {t('room.unverifiedNotice')}
          </p>
        ) : (
          <p className="border-b border-neutral-200 px-4 py-2 text-xs text-neutral-500">
            {t('room.safetyHint')}
          </p>
        )}

        <div ref={scroller} className="flex-1 overflow-y-auto bg-neutral-50 px-4 py-4">
          <ul className="flex flex-col gap-3">
            {messages.map((message) => {
              const showDay = dayStarts.has(message.id);
              const isMine = message.kind === 'user' && message.side === viewerSide;
              const canTranslate =
                message.kind === 'user' &&
                !isMine &&
                message.lang !== '' &&
                message.lang !== locale.slice(0, 2);
              return (
                <li key={message.id} className="contents">
                  {showDay && (
                    <p className="py-1 text-center text-xs text-neutral-500">
                      {formatDayLabel(message.at, locale)}
                    </p>
                  )}
                  <ul className="contents">
                    <MessageItem
                      message={message}
                      isMine={isMine}
                      footer={
                        canTranslate ? (
                          <TranslateMessage
                            conversationId={conversation.id}
                            messageId={message.id}
                            isTranslated={message.id in translated}
                            onTranslated={(text) =>
                              setTranslated((current) => {
                                const rest = { ...current };
                                if (text === null) delete rest[message.id];
                                else rest[message.id] = text;
                                return rest;
                              })
                            }
                          />
                        ) : undefined
                      }
                    />
                    {translated[message.id] && (
                      <li className="flex flex-col items-start gap-1">
                        <p
                          lang={locale}
                          className="max-w-[85%] rounded-card border border-dashed border-neutral-300 bg-neutral-0 px-4 py-2.5 text-sm leading-relaxed text-neutral-900"
                        >
                          {translated[message.id]}
                        </p>
                        <span className="px-1 text-xs text-neutral-500">
                          {t('translate.translated')}
                        </span>
                      </li>
                    )}
                  </ul>
                </li>
              );
            })}
          </ul>
        </div>

        {status === 'requested' && conversation.request ? (
          <>
            <ChatRequestBar
              conversationId={conversation.id}
              viewerSide={viewerSide}
              brandName={conversation.brand.name}
              expiresOn={conversation.request.expiresOn}
              now={now}
              onResponded={(next) => setStatus(next)}
            />
          </>
        ) : (
          <MessageComposer
            conversationId={conversation.id}
            lockedReason={lockedReason}
            onSent={addMessage}
          />
        )}
      </section>

      <RoomSidePanel
        conversation={conversation}
        viewerSide={viewerSide}
        jobs={jobs}
        blockedBy={blockedBy}
        onStatusChanged={handleStatusChanged}
        identityRegistered={gate.isRegistered}
        requestSelect={gate.requestSelect}
        onBlockedChange={setBlockedBy}
      />

      <BottomSheet
        isOpen={isJobsOpen}
        onClose={() => setIsJobsOpen(false)}
        title={t('panel.jobsTitle')}
        closeLabel={t('room.close')}
      >
        <JobThreadList
          jobs={jobs}
          viewerSide={viewerSide}
          creatorName={conversation.creator.name}
          onStatusChanged={handleStatusChanged}
          identityRegistered={gate.isRegistered}
          requestSelect={gate.requestSelect}
        />
      </BottomSheet>
      <BottomSheet
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        title={counterpartName}
        closeLabel={t('room.close')}
      >
        <div className="flex flex-col gap-3">
          <Link href={counterpartHref} className={buttonStyles({ isFullWidth: true })}>
            {isCreatorView ? t('panel.toBrand') : t('panel.toCreator')}
          </Link>
          <RoomSafetyActions
            conversationId={conversation.id}
            viewerSide={viewerSide}
            blockedBy={blockedBy}
            onBlockedChange={(next) => {
              setBlockedBy(next);
              setIsMenuOpen(false);
            }}
            reportSlot={
              <ReportButton
                target={{ type: 'message', id: conversation.id }}
                className={buttonStyles({ isFullWidth: true })}
              >
                {t('safety.report')}
              </ReportButton>
            }
          />
          <Notice>{t('room.menuHint')}</Notice>
        </div>
      </BottomSheet>
      {gate.dialog}
    </div>
  );
}
