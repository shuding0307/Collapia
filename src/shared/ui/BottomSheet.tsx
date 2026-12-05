'use client';

import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { cn } from '../lib';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  title: React.ReactNode;
  closeLabel: string;
  /** 본문이 스크롤돼도 시트 아래에 고정되는 버튼 영역 */
  footer?: React.ReactNode;
  children: React.ReactNode;
}

const DISMISS_DRAG_PX = 80;

// 모바일에서 아래에서 올라오는 시트 (spec/mobile.md). 바깥 누르기 · Esc · 아래로 끌기로 닫힌다.
export function BottomSheet({ isOpen, onClose, title, closeLabel, footer, children }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dragStartY = useRef<number | null>(null);
  const [dragOffset, setDragOffset] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  function handleDragStart(event: React.PointerEvent<HTMLDivElement>) {
    dragStartY.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleDragMove(event: React.PointerEvent<HTMLDivElement>) {
    if (dragStartY.current === null) return;
    setDragOffset(Math.max(0, event.clientY - dragStartY.current));
  }

  function handleDragEnd() {
    if (dragOffset > DISMISS_DRAG_PX) onClose();
    dragStartY.current = null;
    setDragOffset(0);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={typeof title === 'string' ? title : undefined}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={cn(
        'fixed inset-x-0 top-auto bottom-0 m-0 max-h-[88dvh] w-full max-w-none flex-col',
        'rounded-t-card border-0 bg-neutral-0 p-0 text-neutral-900 backdrop:bg-neutral-900/40 open:flex',
      )}
      style={{ transform: dragOffset ? `translateY(${dragOffset}px)` : undefined }}
    >
      <div
        onPointerDown={handleDragStart}
        onPointerMove={handleDragMove}
        onPointerUp={handleDragEnd}
        onPointerCancel={handleDragEnd}
        className="flex shrink-0 touch-none justify-center pt-3 pb-1"
      >
        <span aria-hidden className="h-1 w-10 rounded-full bg-neutral-200" />
      </div>
      <div className="flex shrink-0 items-center justify-between px-4 pt-2 pb-4">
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
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">{children}</div>
      {footer && (
        <div className="shrink-0 border-t border-neutral-200 bg-neutral-0 px-4 py-3">{footer}</div>
      )}
    </dialog>
  );
}
