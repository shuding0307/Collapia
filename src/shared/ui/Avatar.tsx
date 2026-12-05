import { cn } from '../lib';

interface Props {
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'circle' | 'square';
  className?: string;
}

const SIZE_CLASS = {
  sm: 'size-8 text-xs',
  md: 'size-10 text-sm',
  lg: 'size-14 text-base',
  xl: 'size-20 text-xl',
} as const;

// 이미지가 없을 때 이름 첫 글자를 보여준다. 이미지 연결은 업로드 단계에서 붙인다.
export function Avatar({ name, size = 'md', shape = 'circle', className }: Props) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center bg-neutral-100 font-medium text-neutral-600',
        shape === 'circle' ? 'rounded-full' : 'rounded-control',
        SIZE_CLASS[size],
        className,
      )}
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
