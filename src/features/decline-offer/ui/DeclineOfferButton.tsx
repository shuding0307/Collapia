'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { buttonStyles, ConfirmDialog } from '@/shared/ui';

import { declineOffer } from '../api/declineOffer.action';

interface Props {
  offerId: string;
  onDeclined: (offerId: string) => void;
  className?: string;
}

export function DeclineOfferButton({ offerId, onDeclined, className }: Props) {
  const t = useTranslations('myApplications.decline');
  const [isOpen, setIsOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const result = await declineOffer(offerId);
      if (result.ok) {
        setIsOpen(false);
        onDeclined(offerId);
      } else {
        setErrorMessage(result.message);
      }
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setErrorMessage(undefined);
          setIsOpen(true);
        }}
        className={buttonStyles({ className })}
      >
        {t('button')}
      </button>
      <ConfirmDialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={t('title')}
        description={t('description')}
        confirmLabel={t('confirm')}
        cancelLabel={t('keep')}
        onConfirm={handleConfirm}
        isPending={isPending}
        errorMessage={errorMessage}
      />
    </>
  );
}
