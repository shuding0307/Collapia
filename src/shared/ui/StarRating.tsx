import { Star } from 'lucide-react';

import { cn } from '../lib';

interface Props {
  /** 1~5 (소수는 반올림해서 채운다) */
  value: number;
  /** 읽어 주는 문구 (예: "별점 4점, 5점 만점") */
  label: string;
  className?: string;
}

// 별 5개. 색은 글자색을 따르고 채운 별만 진하게 보인다.
export function StarRating({ value, label, className }: Props) {
  const filled = Math.round(value);
  return (
    <span
      role="img"
      aria-label={label}
      className={cn('inline-flex gap-0.5 text-neutral-900', className)}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          aria-hidden
          size={14}
          strokeWidth={1.5}
          className={index < filled ? 'fill-current' : 'text-neutral-300'}
        />
      ))}
    </span>
  );
}
