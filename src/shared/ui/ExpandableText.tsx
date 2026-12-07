'use client';

import { useState } from 'react';

import { cn } from '../lib';

interface Props {
  children: React.ReactNode;
  moreLabel: string;
  lessLabel: string;
  /** 접힌 상태 줄 수 (모바일에서만 접는다. md 이상은 항상 펼침) */
  className?: string;
}

// 긴 글을 모바일에서 3줄로 접고 "더보기" 로 펼친다.
export function ExpandableText({ children, moreLabel, lessLabel, className }: Props) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      <div className={cn(!isExpanded && 'line-clamp-3 md:line-clamp-none', className)}>
        {children}
      </div>
      <button
        type="button"
        aria-expanded={isExpanded}
        onClick={() => setIsExpanded((prev) => !prev)}
        className="self-start text-sm text-neutral-600 underline underline-offset-2 hover:text-neutral-900 md:hidden"
      >
        {isExpanded ? lessLabel : moreLabel}
      </button>
    </div>
  );
}
