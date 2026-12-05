'use client';

import { useState, useTransition } from 'react';

import type { ActionResult } from '@/shared/lib';
import { Button, ConfirmDialog, type ButtonVariant } from '@/shared/ui';

interface Props {
  label: string;
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel: string;
  variant?: ButtonVariant;
  onConfirm: () => Promise<ActionResult<unknown>>;
  /** 서버 액션이 성공했을 때 목록을 바꾼다 */
  onDone: () => void;
}

// 되돌리기 어려운 동작(요청 거절, 초대 취소, 담당 해제)을 한 번 더 묻고 실행한다.
export function ConfirmActionButton({
  label,
  title,
  description,
  confirmLabel,
  cancelLabel,
  variant,
  onConfirm,
  onDone,
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      const result = await onConfirm();
      if (result.ok) {
        setIsOpen(false);
        onDone();
      } else setError(result.message);
    });
  }

  return (
    <>
      <Button
        size="sm"
        variant={variant}
        onClick={() => {
          setError('');
          setIsOpen(true);
        }}
      >
        {label}
      </Button>
      <ConfirmDialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={title}
        description={description}
        confirmLabel={confirmLabel}
        cancelLabel={cancelLabel}
        onConfirm={confirm}
        isPending={isPending}
        errorMessage={error || undefined}
      />
    </>
  );
}
