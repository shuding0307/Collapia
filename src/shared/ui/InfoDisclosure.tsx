'use client';

import { Info } from 'lucide-react';
import { useId, useState } from 'react';

import { cn } from '../lib';

interface Props {
  label: string;
  /** 펼친 상자 맨 위 제목 */
  title: string;
  className?: string;
  children: React.ReactNode;
}

// 정보 아이콘 + 글자 버튼을 누르면 짧은 규칙 안내 상자가 펼쳐진다.
export function InfoDisclosure({ label, title, className, children }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 self-start rounded-md text-sm text-neutral-600 underline underline-offset-2 hover:text-neutral-900"
      >
        <Info aria-hidden size={16} strokeWidth={1.5} />
        {label}
      </button>
      {isOpen && (
        <div
          id={panelId}
          className="rounded-control border border-neutral-200 bg-neutral-50 p-4 text-sm"
        >
          <p className="font-medium text-neutral-900">{title}</p>
          <div className="mt-2 text-neutral-600">{children}</div>
        </div>
      )}
    </div>
  );
}
