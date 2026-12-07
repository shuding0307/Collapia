import { cn } from '../lib';

interface Props {
  name: string;
  /** 사진 주소. 없으면 이름 첫 글자 */
  src?: string | null;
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

// 사진이 있으면 사진, 없으면 이름 첫 글자를 보여준다. 이름이 옆에 같이 나오는 장식이라 스크린리더는 건너뛴다.
export function Avatar({ name, src, size = 'md', shape = 'circle', className }: Props) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center bg-neutral-100 font-medium text-neutral-600',
        shape === 'circle' ? 'rounded-full' : 'rounded-control',
        SIZE_CLASS[size],
        className,
      )}
      style={
        src
          ? {
              backgroundImage: `url(${src})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }
          : undefined
      }
    >
      {src ? null : name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
