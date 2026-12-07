import { cn } from '@/shared/lib';

interface Props {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
  children?: React.ReactNode;
}

// 인증 방법 한 칸: 체크하면 테두리가 진해지고 입력칸이 열린다.
export function MethodCard({ id, title, description, checked, onToggle, children }: Props) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-card border p-4',
        checked ? 'border-neutral-900' : 'border-neutral-200',
      )}
    >
      <label htmlFor={id} className="flex cursor-pointer items-start gap-2.5">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          className="mt-0.5 size-4 shrink-0 accent-accent"
        />
        <span className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-neutral-900">{title}</span>
          <span className="text-sm leading-relaxed text-neutral-600">{description}</span>
        </span>
      </label>
      {checked && children && <div className="flex flex-col gap-3 pl-6.5">{children}</div>}
    </div>
  );
}
