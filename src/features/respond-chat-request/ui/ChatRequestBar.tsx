'use client';

import { useTranslations } from 'next-intl';
import { useTransition } from 'react';

import { daysUntil, type ChatSide } from '@/entities/chat';
import { Button, ConfirmActionButton, Notice } from '@/shared/ui';

import { respondToChatRequest } from '../api/respondToChatRequest.action';

interface Props {
  conversationId: string;
  viewerSide: ChatSide;
  brandName: string;
  /** 요청이 닫히는 날 ("YYYY-MM-DD") */
  expiresOn: string;
  /** 지금 ("YYYY-MM-DDTHH:mm") */
  now: string;
  onResponded: (status: 'open' | 'declined') => void;
}

// 채팅 요청 상태 바: 크리에이터는 수락·거절, 브랜드는 기다리는 중 안내. 수락하면 방이 열리고 14일 동안 답이 없으면 닫힌다.
export function ChatRequestBar({
  conversationId,
  viewerSide,
  brandName,
  expiresOn,
  now,
  onResponded,
}: Props) {
  const t = useTranslations('chat.request');
  const [isPending, startTransition] = useTransition();
  const days = daysUntil(expiresOn, now);

  if (viewerSide === 'brand') {
    return <Notice className="m-3">{t('waiting', { days })}</Notice>;
  }

  return (
    <div className="flex flex-col gap-3 border-t border-neutral-200 p-4">
      <p className="text-sm leading-relaxed text-neutral-900">
        {t('incoming', { brand: brandName, days })}
      </p>
      <div className="flex gap-2">
        <ConfirmActionButton
          label={t('decline')}
          title={t('declineTitle', { brand: brandName })}
          description={t('declineBody')}
          confirmLabel={t('decline')}
          cancelLabel={t('close')}
          onConfirm={() => respondToChatRequest(conversationId, false)}
          onDone={() => onResponded('declined')}
        />
        <Button
          variant="primary"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              const result = await respondToChatRequest(conversationId, true);
              if (result.ok) onResponded('open');
            })
          }
        >
          {t('accept')}
        </Button>
      </div>
    </div>
  );
}
