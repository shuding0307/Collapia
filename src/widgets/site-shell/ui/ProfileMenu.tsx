'use client';

import { FilePen, MessageSquarePlus, PenLine, Settings, UserRound } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState } from 'react';

import { SignOutButton } from '@/features/sign-out';
import { Link } from '@/shared/i18n';
import { Avatar } from '@/shared/ui';

interface Props {
  name: string;
  avatarUrl: string | null;
  profileHref: string | null;
  isCompany: boolean;
  /** 공고 등록·임시글 불러오기를 보여 줄지 (회사·매니저) */
  canPostJob: boolean;
}

const ITEM_CLASS =
  'flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-neutral-900 transition-colors hover:bg-neutral-100';

// 상단 오른쪽 프로필 메뉴 (spec/README 계정 유형과 권한).
export function ProfileMenu({ name, avatarUrl, profileHref, isCompany, canPostJob }: Props) {
  const t = useTranslations('profileMenu');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!isOpen) return;
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsOpen(false);
    }
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={t('open')}
        aria-expanded={isOpen}
        aria-controls={menuId}
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Avatar name={name} src={avatarUrl} size="sm" />
      </button>
      {isOpen && (
        <div
          id={menuId}
          className="absolute top-full right-0 z-40 mt-2 w-60 rounded-card border border-neutral-200 bg-neutral-0 p-1.5"
        >
          <p className="truncate px-3 pt-1.5 pb-2 text-sm font-medium text-neutral-900">{name}</p>
          <div className="my-1 h-px bg-neutral-200" />
          {canPostJob && (
            <>
              <Link href="/studio/jobs/new" className={ITEM_CLASS} onClick={() => setIsOpen(false)}>
                <PenLine aria-hidden size={16} strokeWidth={1.5} className="text-neutral-500" />
                {t('postJob')}
              </Link>
              <Link
                href="/studio/jobs?tab=draft"
                className={ITEM_CLASS}
                onClick={() => setIsOpen(false)}
              >
                <FilePen aria-hidden size={16} strokeWidth={1.5} className="text-neutral-500" />
                {t('loadDraft')}
              </Link>
              <div className="my-1 h-px bg-neutral-200" />
            </>
          )}
          {profileHref && (
            <Link href={profileHref} className={ITEM_CLASS} onClick={() => setIsOpen(false)}>
              <UserRound aria-hidden size={16} strokeWidth={1.5} className="text-neutral-500" />
              {isCompany ? t('companyPage') : t('myProfile')}
            </Link>
          )}
          <Link
            href="/me/settings/notifications"
            className={ITEM_CLASS}
            onClick={() => setIsOpen(false)}
          >
            <Settings aria-hidden size={16} strokeWidth={1.5} className="text-neutral-500" />
            {t('settings')}
          </Link>
          <Link href="/me/feedback" className={ITEM_CLASS} onClick={() => setIsOpen(false)}>
            <MessageSquarePlus
              aria-hidden
              size={16}
              strokeWidth={1.5}
              className="text-neutral-500"
            />
            {t('feedback')}
          </Link>
          <div className="my-1 h-px bg-neutral-200" />
          <SignOutButton className={`${ITEM_CLASS} text-neutral-600 [&>svg]:text-neutral-500`} />
        </div>
      )}
    </div>
  );
}
