'use client';

import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';

import { cn } from '@/shared/lib';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  title: React.ReactNode;
  closeLabel: string;
  /** wide: 내용이 많은 상세 (PC 에서 더 넓게) */
  size?: 'default' | 'wide';
  children: React.ReactNode;
}

// 목록 옆에서 열리는 상세 패널: PC 는 오른쪽에서 나오는 패널, 모바일은 화면 전체. Esc · 바깥 누르기 · 닫기 버튼으로 닫힌다.
export function SidePanel({
  isOpen,
  onClose,
  title,
  closeLabel,
  size = 'default',
  children,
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
      aria-label={typeof title === 'string' ? title : undefined}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={cn(
        'fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-none flex-col border-0 bg-neutral-0 p-0 text-neutral-900 backdrop:bg-neutral-900/40 open:flex md:border-l md:border-neutral-200',
        size === 'wide' ? 'md:w-[44rem]' : 'md:w-[28rem]',
      )}
    >
      <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-5 py-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-9 items-center gap-1 rounded-control px-2 text-sm text-neutral-600 hover:bg-neutral-100"
        >
          {closeLabel}
          <X aria-hidden size={16} strokeWidth={1.5} />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
    </dialog>
  );
}
