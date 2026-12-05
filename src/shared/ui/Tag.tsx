import { cn } from '../lib';

interface Props {
  children: React.ReactNode;
  className?: string;
}

// 카드 안의 속성 표시(플랫폼, 공고 유형 등). 누를 수 없다.
export function Tag({ children, className }: Props) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-md bg-neutral-100 px-2 text-xs text-neutral-600',
        className,
      )}
    >
      {children}
    </span>
  );
}
