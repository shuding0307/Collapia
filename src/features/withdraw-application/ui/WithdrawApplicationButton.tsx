'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { buttonStyles, ConfirmDialog } from '@/shared/ui';

import { withdrawApplication } from '../api/withdrawApplication.action';

interface Props {
  applicationId: string;
  /** 취소가 끝나면 목록 상태를 바꾸도록 알린다 */
  onWithdrawn: (applicationId: string) => void;
  className?: string;
}

export function WithdrawApplicationButton({ applicationId, onWithdrawn, className }: Props) {
  const t = useTranslations('myApplications.withdraw');
  const [isOpen, setIsOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const result = await withdrawApplication(applicationId);
      if (result.ok) {
        setIsOpen(false);
        onWithdrawn(applicationId);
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
        className={buttonStyles({ variant: 'ghost', className })}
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
