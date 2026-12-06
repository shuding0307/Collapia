import { cn } from '../../lib';

export interface BarListItem {
  key: string;
  label: string;
  value: number;
}

interface Props {
  items: BarListItem[];
  /** 막대 색 (CSS 색) */
  color?: string;
  className?: string;
}

// 순위가 있는 가로 막대 목록 (카테고리별 공고 등). 막대는 24px 이하로 얇게, 값은 막대 끝에 둔다.
export function BarList({ items, color = 'var(--color-neutral-900)', className }: Props) {
  const max = Math.max(...items.map((item) => item.value), 1);
  return (
    <ul className={cn('flex flex-col gap-2.5', className)}>
      {items.map((item) => (
        <li
          key={item.key}
          className="grid grid-cols-[6.5rem_1fr] items-center gap-3 text-sm sm:grid-cols-[7.5rem_1fr]"
        >
          <span className="truncate text-neutral-600">{item.label}</span>
          <span className="flex items-center gap-2">
            <span
              className="block h-3 rounded-r-[4px]"
              style={{
                width: `${Math.max((item.value / max) * 100, 2)}%`,
                backgroundColor: color,
                maxWidth: 'calc(100% - 2.5rem)',
              }}
            />
            <span className="text-neutral-900 tabular-nums">{item.value}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
