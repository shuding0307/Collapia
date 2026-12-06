'use client';

import { cn } from '../lib';

export interface ButtonTabItem<T extends string> {
  value: T;
  label: React.ReactNode;
  count?: number;
}

interface Props<T extends string> {
  label: string;
  items: ButtonTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

// 화면 안에서 목록을 바꾸는 알약형 탭 (관리자 목록의 상태 탭). 주소가 바뀌는 탭은 LinkTabs 를 쓴다.
export function ButtonTabs<T extends string>({
  label,
  items,
  value,
  onChange,
  className,
}: Props<T>) {
  return (
    <nav aria-label={label} className={cn('flex gap-2 overflow-x-auto', className)}>
      {items.map((item) => {
        const isActive = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(item.value)}
            className={cn(
              'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-control border px-3 text-sm transition-colors',
              isActive
                ? 'border-neutral-900 bg-neutral-900 font-medium text-neutral-0'
                : 'border-neutral-200 bg-neutral-0 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900',
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span
                className={cn(
                  'text-xs tabular-nums',
                  isActive ? 'text-neutral-300' : 'text-neutral-500',
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
