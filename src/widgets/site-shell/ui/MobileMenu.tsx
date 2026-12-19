'use client';

import {
  Building2,
  ClipboardList,
  FileText,
  Handshake,
  Menu,
  Search,
  SquarePen,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

import { Link, usePathname } from '@/shared/i18n';
import { cn } from '@/shared/lib';

import type { TabIcon } from '../config/nav';
import { findActiveHref } from '../lib/findActiveHref';

const ICONS: Partial<Record<TabIcon, LucideIcon>> = {
  search: Search,
  applications: FileText,
  collaborations: Handshake,
  postJob: SquarePen,
  applicants: ClipboardList,
  profile: UserRound,
  company: Building2,
};

interface Item {
  href: string;
  label: string;
  icon?: TabIcon;
}

interface Props {
  items: Item[];
}

// 모바일 헤더 오른쪽 햄버거 버튼과 오른쪽에서 나오는 메뉴 서랍 (spec/mobile.md). PC 에서는 상단 메뉴가 같은 역할을 한다.
export function MobileMenu({ items }: Props) {
  const t = useTranslations('nav');
  const [isOpen, setIsOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const activeHref = findActiveHref(
    pathname,
    items.map((item) => item.href),
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label={t('menuOpen')}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
        className="flex size-9 items-center justify-center rounded-full text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Menu aria-hidden size={20} strokeWidth={1.5} />
      </button>
      <dialog
        ref={dialogRef}
        aria-label={t('menuTitle')}
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setIsOpen(false);
        }}
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-72 max-w-[85vw] flex-col border-0 border-l border-neutral-200 bg-neutral-0 p-0 text-neutral-900 backdrop:bg-neutral-900/40 open:flex"
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-neutral-200 px-4">
          <p className="text-base font-semibold">{t('menuTitle')}</p>
          <button
            type="button"
            aria-label={t('menuClose')}
            onClick={() => setIsOpen(false)}
            className="flex size-9 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-100"
          >
            <X aria-hidden size={18} strokeWidth={1.5} />
          </button>
        </div>
        <nav aria-label={t('menuTitle')} className="min-h-0 flex-1 overflow-y-auto p-2">
          <ul>
            {items.map((item) => {
              const Icon = item.icon ? ICONS[item.icon] : undefined;
              const isActive = item.href === activeHref;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setIsOpen(false)}
                    className={cn(
                      'flex h-12 items-center gap-3 rounded-md px-3 text-[15px] transition-colors hover:bg-neutral-100',
                      isActive ? 'font-medium text-accent' : 'text-neutral-900',
                    )}
                  >
                    {Icon && <Icon aria-hidden size={18} strokeWidth={1.5} />}
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </dialog>
    </div>
  );
}
