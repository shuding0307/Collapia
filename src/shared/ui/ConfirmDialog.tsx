'use client';

import { useEffect, useRef } from 'react';

import { buttonStyles } from './button-styles';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  isPending?: boolean;
  /** 확인이 막혔을 때 보여줄 오류 문구 */
  errorMessage?: string;
}

// 되돌리기 어려운 동작(지원 취소, 제안 거절) 전에 한 번 더 묻는 가운데 창. Esc · 바깥 누르기로 닫힌다.
export function ConfirmDialog({
  isOpen,
  onClose,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  isPending = false,
  errorMessage,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-card border border-neutral-200 bg-neutral-0 p-6 text-neutral-900 backdrop:bg-neutral-900/40"
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <h2 className="text-lg font-semibold">{title}</h2>
          {description && <p className="text-sm leading-relaxed text-neutral-600">{description}</p>}
        </div>
        {errorMessage && (
          <p role="alert" className="text-sm text-danger">
            {errorMessage}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={buttonStyles({ size: 'sm' })}>
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isPending}
            className={buttonStyles({ variant: 'danger', size: 'sm' })}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
