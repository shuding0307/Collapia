import { cn } from '../lib';

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

interface Props {
  tone?: BadgeTone;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

const TONE_CLASS: Record<BadgeTone, string> = {
  neutral: 'border-neutral-200 text-neutral-600',
  accent: 'border-accent/30 text-accent',
  success: 'border-success/30 text-success',
  warning: 'border-warning/30 text-warning',
  danger: 'border-danger/30 text-danger',
};

// 상태 표시. 상태색은 글자·테두리에만 쓴다 (DESIGN 2장).
export function Badge({ tone = 'neutral', icon, children, className }: Props) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1 rounded-md border bg-neutral-0 px-2 text-xs font-medium whitespace-nowrap',
        TONE_CLASS[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
