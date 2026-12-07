import { Link } from '../i18n';
import { cn } from '../lib';

export interface LinkTabItem {
  href: string;
  label: React.ReactNode;
  count?: number;
}

interface Props {
  items: LinkTabItem[];
  activeHref: string;
  label: string;
  variant?: 'underline' | 'segment' | 'pill';
  className?: string;
}

// 주소가 바뀌는 탭 ("공고 | 브랜드", 상태별 목록 등). 탭 전환은 링크 이동이라 서버 컴포넌트로 충분하다.
export function LinkTabs({ items, activeHref, label, variant = 'underline', className }: Props) {
  return (
    <nav
      aria-label={label}
      className={cn(
        variant === 'underline' && 'flex gap-6 border-b border-neutral-200',
        variant === 'segment' && 'inline-flex gap-1 rounded-control bg-neutral-100 p-1',
        variant === 'pill' && 'flex gap-2 overflow-x-auto',
        className,
      )}
    >
      {items.map((item) => {
        const isActive = item.href === activeHref;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'inline-flex items-center gap-1.5 text-sm transition-colors',
              variant === 'pill' &&
                cn(
                  'h-9 shrink-0 rounded-control border px-3',
                  isActive
                    ? 'border-neutral-900 bg-neutral-900 font-medium text-neutral-0'
                    : 'border-neutral-200 bg-neutral-0 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900',
                ),
              variant === 'underline' &&
                cn(
                  '-mb-px border-b-2 pb-3',
                  isActive
                    ? 'border-neutral-900 font-medium text-neutral-900'
                    : 'border-transparent text-neutral-500 hover:text-neutral-900',
                ),
              variant === 'segment' &&
                cn(
                  'h-8 rounded-md px-3',
                  isActive
                    ? 'bg-neutral-0 font-medium text-neutral-900'
                    : 'text-neutral-500 hover:text-neutral-900',
                ),
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span
                className={cn(
                  'text-xs tabular-nums',
                  variant === 'pill' && isActive ? 'text-neutral-300' : 'text-neutral-500',
                )}
              >
                {item.count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
