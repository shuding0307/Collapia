import { cn } from '../lib';

interface Props {
  size?: 'narrow' | 'medium' | 'wide';
  className?: string;
  children: React.ReactNode;
}

const SIZE_CLASS = {
  narrow: 'max-w-md',
  medium: 'max-w-3xl',
  wide: 'max-w-6xl',
} as const;

// 페이지 본문 폭. PC 기준 넓은 화면은 1152px(6xl)까지만 늘어난다.
export function PageContainer({ size = 'wide', className, children }: Props) {
  return (
    <div className={cn('mx-auto w-full px-4 md:px-8', SIZE_CLASS[size], className)}>{children}</div>
  );
}
