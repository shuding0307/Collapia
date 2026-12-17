'use client';

import { Info } from 'lucide-react';
import { useId, useState } from 'react';

import { cn } from '../lib';

interface Props {
  label: string;
  /** 펼친 상자 맨 위 제목 */
  title: string;
  /** click: 눌러서 펼침(기본) / hover: 마우스를 올리거나 키보드로 초점이 가면 떠 있는 상자로 보임 (터치는 눌러서) */
  trigger?: 'click' | 'hover';
  /** 아이콘만 보이고 label 은 스크린 리더용 */
  iconOnly?: boolean;
  className?: string;
  children: React.ReactNode;
}

// 정보 아이콘 + 글자 버튼으로 짧은 규칙 안내 상자를 보여준다.
export function InfoDisclosure({
  label,
  title,
  trigger = 'click',
  iconOnly = false,
  className,
  children,
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();
  const isHover = trigger === 'hover';

  return (
    <div
      className={cn(isHover ? 'relative self-start' : 'flex flex-col gap-2', className)}
      onMouseEnter={isHover ? () => setIsOpen(true) : undefined}
      onMouseLeave={isHover ? () => setIsOpen(false) : undefined}
      onFocus={isHover ? () => setIsOpen(true) : undefined}
      onBlur={isHover ? () => setIsOpen(false) : undefined}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((prev) => (isHover ? true : !prev))}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setIsOpen(false);
        }}
        aria-label={iconOnly ? label : undefined}
        className={cn(
          'inline-flex cursor-pointer items-center gap-1.5 self-start rounded-md text-sm text-neutral-600 hover:text-neutral-900',
          !iconOnly && 'underline underline-offset-2',
        )}
      >
        <Info aria-hidden size={16} strokeWidth={1.5} />
        {!iconOnly && label}
      </button>
      {isOpen && (
        <div
          id={panelId}
          role={isHover ? 'tooltip' : undefined}
          className={cn(
            'rounded-control border border-neutral-200 bg-neutral-50 p-4 text-left text-sm font-normal',
            isHover && 'absolute top-full left-0 z-20 mt-2 w-72 bg-neutral-0 shadow-md',
          )}
        >
          <p className="font-medium text-neutral-900">{title}</p>
          <div className="mt-2 text-neutral-600">{children}</div>
        </div>
      )}
    </div>
  );
}
