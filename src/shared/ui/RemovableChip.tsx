import { X } from 'lucide-react';

import { cn } from '../lib';

interface Props {
  label: string;
  /** 빼기 버튼의 스크린 리더용 이름 (예: "일본어 빼기") */
  removeLabel: string;
  onRemove: () => void;
  className?: string;
}

// 직접 추가한 값처럼 고른 상태로만 보이고 x 로 뺄 수 있는 칩. 모양은 고른 Chip 과 같다.
export function RemovableChip({ label, removeLabel, onRemove, className }: Props) {
  return (
    <span
      className={cn(
        'inline-flex h-8 items-center gap-1 rounded-control border border-accent bg-accent-subtle pr-1 pl-3 text-sm text-accent',
        className,
      )}
    >
      {label}
      <button
        type="button"
        aria-label={removeLabel}
        onClick={onRemove}
        className="inline-flex size-6 items-center justify-center rounded-md transition-colors hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-accent"
      >
        <X aria-hidden size={16} strokeWidth={1.5} />
      </button>
    </span>
  );
}
