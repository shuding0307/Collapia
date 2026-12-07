import { cn } from '../lib';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'lg' | 'md' | 'sm';

interface Options {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isFullWidth?: boolean;
  className?: string;
}

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: 'border-accent bg-accent text-neutral-0 hover:border-accent-hover hover:bg-accent-hover',
  secondary:
    'border-neutral-200 bg-neutral-0 text-neutral-900 hover:border-neutral-300 hover:bg-neutral-50',
  ghost:
    'border-transparent bg-transparent text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900',
  danger: 'border-neutral-200 bg-neutral-0 text-danger hover:border-danger',
};

const SIZE_CLASS: Record<ButtonSize, string> = {
  /** 랜딩의 대표 행동 하나 (사전 신청하기 등) */
  lg: 'h-13 px-7 text-base',
  md: 'h-11 px-4 text-sm',
  sm: 'h-9 px-3 text-sm',
};

// 버튼과 링크 버튼(<Link className={buttonStyles()}>)이 같은 모양을 쓰도록 클래스만 만든다.
export function buttonStyles({
  variant = 'secondary',
  size = 'md',
  isFullWidth,
  className,
}: Options = {}) {
  return cn(
    'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-control border font-medium whitespace-nowrap',
    'transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
    'disabled:pointer-events-none disabled:opacity-50',
    VARIANT_CLASS[variant],
    SIZE_CLASS[size],
    isFullWidth && 'w-full',
    className,
  );
}
