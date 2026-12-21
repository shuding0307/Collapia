'use client';

import { useEffect, useRef } from 'react';

import { buttonStyles } from './button-styles';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  /** 오류 문구. 줄바꿈은 그대로 보여준다 */
  message: string;
  closeLabel: string;
}

// 저장 실패 같은 "전체 오류"를 화면 가운데에 띄우는 알림 창. 확인 버튼 하나뿐이고 Esc · 바깥 누르기로도 닫힌다.
// 칸별 검증 오류는 칸 아래에 그대로 두고, 놓치면 안 되는 전체 오류만 여기에 쓴다 (브라우저 alert 는 쓰지 않는다).
export function ErrorDialog({ isOpen, onClose, title, message, closeLabel }: Props) {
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
      role="alertdialog"
      aria-labelledby="error-dialog-title"
      aria-describedby="error-dialog-message"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-card border border-neutral-200 bg-neutral-0 p-6 text-neutral-900 backdrop:bg-neutral-900/40"
    >
      <div className="flex flex-col gap-4">
        <h2 id="error-dialog-title" className="text-lg font-semibold">
          {title}
        </h2>
        <p id="error-dialog-message" className="text-sm whitespace-pre-line text-neutral-600">
          {message}
        </p>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className={buttonStyles({ variant: 'primary', isFullWidth: true })}
        >
          {closeLabel}
        </button>
      </div>
    </dialog>
  );
}
