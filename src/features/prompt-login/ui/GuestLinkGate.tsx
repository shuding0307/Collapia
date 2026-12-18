'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { isGuestPathAllowed } from '@/shared/config/guest-access';
import { Link } from '@/shared/i18n';
import { splitLocalePath } from '@/shared/i18n/locale-path';
import { loginHref } from '@/shared/lib';
import { buttonStyles, Dialog } from '@/shared/ui';

// 새 탭 열기(Ctrl·Cmd·Shift·가운데 버튼)는 그대로 둔다. 그 탭에서는 proxy 가 로그인으로 보낸다.
function findGatedPath(event: MouseEvent): string | null {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return null;
  }
  const anchor = event.target instanceof Element ? event.target.closest('a') : null;
  if (!anchor?.href) return null;
  const url = new URL(anchor.href);
  if (url.origin !== window.location.origin) return null;
  const { path } = splitLocalePath(url.pathname);
  return isGuestPathAllowed(path) ? null : `${path}${url.search}`;
}

// 로그인하지 않은 사람이 로그인이 필요한 화면의 링크를 누르면, 이동하지 않고 로그인 안내 창을 연다.
// 링크마다 따로 처리하지 않도록 문서 전체의 클릭을 Link 보다 먼저(capture) 받는다.
export function GuestLinkGate() {
  const t = useTranslations('loginPrompt');
  const [isOpen, setIsOpen] = useState(false);
  const [target, setTarget] = useState('/');

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      const path = findGatedPath(event);
      if (!path) return;
      event.preventDefault();
      event.stopPropagation();
      setTarget(path);
      setIsOpen(true);
    }
    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, []);

  const close = () => setIsOpen(false);

  return (
    <Dialog isOpen={isOpen} onClose={close} title={t('title')} closeLabel={t('close')}>
      <p className="text-sm leading-relaxed text-neutral-600">{t('description')}</p>
      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <Link
          href={loginHref(target)}
          onClick={close}
          className={buttonStyles({ variant: 'primary', className: 'sm:flex-1' })}
        >
          {t('login')}
        </Link>
        <Link href="/signup" onClick={close} className={buttonStyles({ className: 'sm:flex-1' })}>
          {t('signup')}
        </Link>
      </div>
    </Dialog>
  );
}
