'use client';

import {
  Building2,
  ClipboardList,
  FileText,
  Handshake,
  MessageSquare,
  Search,
  SquarePen,
  UserRound,
  type LucideIcon,
} from 'lucide-react';

import { usePathname } from '@/shared/i18n';
import { Link } from '@/shared/i18n';
import { cn } from '@/shared/lib';

import { findActiveHref } from '../lib/findActiveHref';
import type { TabIcon } from '../config/nav';

const ICONS: Record<TabIcon, LucideIcon> = {
  search: Search,
  applications: FileText,
  collaborations: Handshake,
  messages: MessageSquare,
  postJob: SquarePen,
  applicants: ClipboardList,
  profile: UserRound,
  company: Building2,
};

interface Item {
  href: string;
  label: string;
  icon: TabIcon;
}

interface Props {
  items: Item[];
  label: string;
}

// 모바일 하단 탭 (spec/mobile.md). PC 에서는 상단 메뉴가 같은 역할을 한다.
export function BottomTabs({ items, label }: Props) {
  const pathname = usePathname();
  const activeHref = findActiveHref(
    pathname,
    items.map((item) => item.href),
  );

  return (
    <nav
      aria-label={label}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-neutral-200 bg-neutral-0 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid auto-cols-fr grid-flow-col">
        {items.map((item) => {
          const Icon = ICONS[item.icon];
          const isActive = item.href === activeHref;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex h-14 flex-col items-center justify-center gap-1 px-1 text-[11px] leading-none',
                  isActive ? 'font-medium text-accent' : 'text-neutral-500',
                )}
              >
                <Icon aria-hidden size={20} strokeWidth={1.5} />
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
