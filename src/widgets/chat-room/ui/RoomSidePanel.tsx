'use client';

import { useTranslations } from 'next-intl';

import type { ApplicationStatus, ChatSide, ConversationDetail, JobThread } from '@/entities/chat';
import { RoomSafetyActions } from '@/features/block-conversation';
import { ReportButton } from '@/features/report-content';
import { Link } from '@/shared/i18n';
import { Avatar, buttonStyles, Card } from '@/shared/ui';

import { JobThreadList } from './JobThreadList';

interface Props {
  conversation: ConversationDetail;
  viewerSide: ChatSide;
  jobs: JobThread[];
  blockedBy: ChatSide | null;
  onStatusChanged: (thread: JobThread, status: ApplicationStatus) => void;
  identityRegistered: boolean;
  requestSelect: (proceed: () => void) => void;
  onBlockedChange: (blockedBy: ChatSide | null) => void;
}

// PC 오른쪽 패널: 상대 정보(브랜드 페이지·크리에이터 프로필), 이 상대와 진행 중인 공고, 신고·차단 (spec/chat.md).
export function RoomSidePanel({
  conversation,
  viewerSide,
  jobs,
  blockedBy,
  onStatusChanged,
  identityRegistered,
  requestSelect,
  onBlockedChange,
}: Props) {
  const t = useTranslations('chat.panel');
  const tSafety = useTranslations('chat.safety');
  const isCreatorView = viewerSide === 'creator';
  const name = isCreatorView ? conversation.brand.name : conversation.creator.name;
  const href = isCreatorView
    ? `/brands/${conversation.brand.slug}`
    : `/creators/${conversation.creator.handle}`;

  return (
    <aside className="hidden flex-col gap-4 md:flex">
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex items-center gap-3">
          <Avatar name={name} shape={isCreatorView ? 'square' : 'circle'} />
          <span className="text-sm font-semibold text-neutral-900">{name}</span>
        </div>
        <Link href={href} className={buttonStyles({ size: 'sm', isFullWidth: true })}>
          {isCreatorView ? t('toBrand') : t('toCreator')}
        </Link>
      </Card>
      <Card className="flex flex-col gap-3 p-4">
        <h2 className="text-sm font-semibold text-neutral-900">{t('jobsTitle')}</h2>
        <JobThreadList
          jobs={jobs}
          viewerSide={viewerSide}
          creatorName={conversation.creator.name}
          onStatusChanged={onStatusChanged}
          identityRegistered={identityRegistered}
          requestSelect={requestSelect}
        />
      </Card>
      <RoomSafetyActions
        conversationId={conversation.id}
        viewerSide={viewerSide}
        blockedBy={blockedBy}
        onBlockedChange={onBlockedChange}
        reportSlot={
          <ReportButton
            target={{ type: 'message', id: conversation.id }}
            className={buttonStyles({ isFullWidth: true })}
          >
            {tSafety('report')}
          </ReportButton>
        }
      />
    </aside>
  );
}
