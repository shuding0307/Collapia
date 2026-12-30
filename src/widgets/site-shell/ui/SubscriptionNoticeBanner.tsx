'use client';

import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, useSyncExternalStore } from 'react';

import { Link } from '@/shared/i18n';

// 닫은 사실은 이 브라우저에만 남긴다 (저장소를 못 쓰면 매번 보인다).
const STORAGE_KEY = 'subscription-notice-dismissed';

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  return () => window.removeEventListener('storage', onChange);
}

function isNotDismissed() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== '1';
  } catch {
    return true;
  }
}

// 영상 관리 구독 안내 배너 (회사·매니저). 약관 제16조의4 사전 고지.
export function SubscriptionNoticeBanner() {
  const t = useTranslations('subscriptionNotice.banner');
  // 서버 렌더에서는 숨겨 두어서, 이미 닫은 사람에게 잠깐 보였다 사라지지 않게 한다.
  const isStored = useSyncExternalStore(subscribe, isNotDismissed, () => false);
  const [isClosed, setIsClosed] = useState(false);

  if (!isStored || isClosed) return null;

  function dismiss() {
    setIsClosed(true);
    try {
      window.localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // 저장소를 못 써도 이번 화면에서는 닫힌다
    }
  }

  return (
    <aside aria-label={t('label')} className="border-b border-neutral-200 bg-neutral-50">
      <div className="mx-auto flex w-full max-w-6xl items-start gap-3 px-4 py-2.5 text-sm md:px-8">
        <p className="min-w-0 flex-1 leading-relaxed text-neutral-600">
          {t('text')}{' '}
          <Link
            href="/notices/subscription"
            className="font-medium text-accent underline-offset-2 hover:text-accent-hover hover:underline"
          >
            {t('link')}
          </Link>
        </p>
        <button
          type="button"
          onClick={dismiss}
          aria-label={t('dismiss')}
          className="-mr-1 shrink-0 rounded-control p-1 text-neutral-500 transition-colors hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <X aria-hidden size={16} strokeWidth={1.5} />
        </button>
      </div>
    </aside>
  );
}
