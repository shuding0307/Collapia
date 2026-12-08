'use client';

import { useState, useTransition } from 'react';

import type { ActionResult } from '../lib';

import { Button } from './Button';
import type { ButtonSize, ButtonVariant } from './button-styles';
import { ConfirmDialog } from './ConfirmDialog';

interface Props {
  label: string;
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** 여는 버튼에 붙이는 클래스 (자리를 채우는 너비 등) */
  className?: string;
  onConfirm: () => Promise<ActionResult<unknown>>;
  /** 서버 액션이 성공했을 때 목록을 바꾼다 */
  onDone: () => void;
}

// 요청 거절·초대 취소·담당 해제처럼 되돌리기 어려운 동작을 한 번 더 묻고 서버 액션을 실행한다.
export function ConfirmActionButton({
  label,
  title,
  description,
  confirmLabel,
  cancelLabel,
  variant,
  size,
  className,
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
        size={size}
        variant={variant}
        className={className}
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
