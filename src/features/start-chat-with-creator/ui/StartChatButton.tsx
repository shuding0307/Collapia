'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { Link } from '@/shared/i18n';
import { Button, buttonStyles, Dialog, Field, Textarea } from '@/shared/ui';

import { startChatWithCreator } from '../api/startChatWithCreator.action';
import { FIRST_MESSAGE_MAX } from '../model/limits';

interface Props {
  collaborationId: string;
  creatorName: string;
  /** 이미 열린 채팅방 */
  conversationId: string | null;
  size?: 'sm' | 'md';
  className?: string;
}

// "채팅": 방이 있으면 그 방으로, 없으면 첫 메시지를 적어 바로 연다 (선정한 크리에이터라 수락이 필요 없다).
export function StartChatButton({
  collaborationId,
  creatorName,
  conversationId,
  size,
  className,
}: Props) {
  const t = useTranslations('collabs.chat');
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [opened, setOpened] = useState<{ id: string | null } | null>(null);
  const [isPending, startTransition] = useTransition();

  const openId = conversationId ?? opened?.id ?? null;
  if (openId || opened) {
    return (
      <Link
        href={openId ? `/messages/${openId}` : '/messages'}
        className={buttonStyles({ size, className })}
      >
        {t('open')}
      </Link>
    );
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await startChatWithCreator(collaborationId, message);
      if (result.ok) {
        setOpened({ id: result.data.conversationId });
        setIsOpen(false);
      } else setError(result.fieldErrors?.message ?? result.message);
    });
  }

  return (
    <>
      <Button size={size} className={className} onClick={() => setIsOpen(true)}>
        {t('button')}
      </Button>
      <Dialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={t('title', { name: creatorName })}
        closeLabel={t('close')}
      >
        <form noValidate onSubmit={submit} className="flex flex-col gap-3">
          <p className="text-sm text-neutral-600">{t('intro')}</p>
          <Field
            label={t('message')}
            htmlFor={`first-message-${collaborationId}`}
            error={error}
            hint={t('count', { count: message.length, max: FIRST_MESSAGE_MAX })}
          >
            <Textarea
              id={`first-message-${collaborationId}`}
              rows={4}
              value={message}
              maxLength={FIRST_MESSAGE_MAX}
              onChange={(event) => {
                setMessage(event.target.value);
                setError('');
              }}
            />
          </Field>
          <Button type="submit" variant="primary" disabled={isPending}>
            {isPending ? t('sending') : t('send')}
          </Button>
        </form>
      </Dialog>
    </>
  );
}
