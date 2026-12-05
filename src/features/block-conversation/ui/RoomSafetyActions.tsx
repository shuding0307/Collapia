'use client';

import { useTranslations } from 'next-intl';
import { useTransition } from 'react';

import type { ChatSide } from '@/entities/chat';
import { Link } from '@/shared/i18n';
import { Button, buttonStyles, ConfirmActionButton } from '@/shared/ui';

import { blockConversation, unblockConversation } from '../api/blockConversation.action';

interface Props {
  conversationId: string;
  viewerSide: ChatSide;
  blockedBy: ChatSide | null;
  onBlockedChange: (blockedBy: ChatSide | null) => void;
}

// 신고하기 · 차단하기(방 단위). 차단한 쪽만 풀 수 있어서, 상대가 차단한 방에는 해제 버튼이 없다.
export function RoomSafetyActions({
  conversationId,
  viewerSide,
  blockedBy,
  onBlockedChange,
}: Props) {
  const t = useTranslations('chat.safety');
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-2">
      <Link
        href={`/report?conversation=${conversationId}`}
        className={buttonStyles({ isFullWidth: true })}
      >
        {t('report')}
      </Link>
      {blockedBy === null && (
        <ConfirmActionButton
          label={t('block')}
          title={t('blockTitle')}
          description={t('blockBody')}
          confirmLabel={t('block')}
          cancelLabel={t('close')}
          onConfirm={() => blockConversation(conversationId)}
          onDone={() => onBlockedChange(viewerSide)}
        />
      )}
      {blockedBy === viewerSide && (
        <Button
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              const result = await unblockConversation(conversationId);
              if (result.ok) onBlockedChange(null);
            })
          }
        >
          {t('unblock')}
        </Button>
      )}
    </div>
  );
}
