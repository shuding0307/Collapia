import { cn } from '../lib';

interface Props extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: React.ReactNode;
  type?: 'checkbox' | 'radio';
}

// 필터처럼 여러 개 중 고르는 선택지. 실제 input 을 숨겨 두어 키보드·폼 전송이 그대로 된다.
export function Chip({ label, type = 'checkbox', className, ...rest }: Props) {
  return (
    <label className={cn('cursor-pointer', className)}>
      <input type={type} className="peer sr-only" {...rest} />
      <span
        className={cn(
          'inline-flex h-8 items-center rounded-control border border-neutral-200 bg-neutral-0 px-3 text-sm text-neutral-600',
          'transition-colors hover:border-neutral-300',
          'peer-checked:border-accent peer-checked:bg-accent-subtle peer-checked:text-accent',
          'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent',
        )}
      >
        {label}
      </span>
    </label>
  );
}
