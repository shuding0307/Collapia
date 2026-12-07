'use client';

import { useTranslations } from 'next-intl';
import { useTransition } from 'react';

import type { ChatSide } from '@/entities/chat';
import { Button, ConfirmActionButton } from '@/shared/ui';

import { blockConversation, unblockConversation } from '../api/blockConversation.action';

interface Props {
  conversationId: string;
  viewerSide: ChatSide;
  blockedBy: ChatSide | null;
  onBlockedChange: (blockedBy: ChatSide | null) => void;
  /** 신고하기 버튼 (신고 창은 상위 위젯이 붙인다) */
  reportSlot: React.ReactNode;
}

// 신고하기 · 차단하기(방 단위). 차단한 쪽만 풀 수 있어서, 상대가 차단한 방에는 해제 버튼이 없다.
export function RoomSafetyActions({
  conversationId,
  viewerSide,
  blockedBy,
  onBlockedChange,
  reportSlot,
}: Props) {
  const t = useTranslations('chat.safety');
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-2">
      {reportSlot}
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
