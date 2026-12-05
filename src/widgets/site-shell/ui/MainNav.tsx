'use client';

import { usePathname } from '@/shared/i18n';
import { Link } from '@/shared/i18n';
import { cn } from '@/shared/lib';

interface Item {
  href: string;
  label: string;
}

interface Props {
  items: Item[];
  label: string;
}

// 가장 길게 겹치는 메뉴 하나만 활성으로 표시한다 (/studio/jobs/new 에서 /studio/jobs 가 같이 켜지지 않게).
function findActiveHref(pathname: string, items: Item[]) {
  return items
    .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

export function MainNav({ items, label }: Props) {
  const pathname = usePathname();
  const activeHref = findActiveHref(pathname, items);

  return (
    <nav aria-label={label} className="flex items-center gap-1">
      {items.map((item) => {
        const isActive = item.href === activeHref;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'inline-flex h-9 items-center rounded-control px-3 text-sm transition-colors',
              isActive
                ? 'font-medium text-neutral-900'
                : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900',
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
