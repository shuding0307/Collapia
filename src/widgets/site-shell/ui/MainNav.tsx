'use client';

import { usePathname } from '@/shared/i18n';
import { Link } from '@/shared/i18n';
import { cn } from '@/shared/lib';

import { findActiveHref } from '../lib/findActiveHref';

interface Item {
  href: string;
  label: string;
}

interface Props {
  items: Item[];
  label: string;
}

export function MainNav({ items, label }: Props) {
  const pathname = usePathname();
  const activeHref = findActiveHref(
    pathname,
    items.map((item) => item.href),
  );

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
