'use client';

import { MessageSquarePlus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { SendFeedbackDialog } from './SendFeedbackDialog';

// PC 오른쪽 아래 (모바일은 프로필 메뉴에서 연다) "의견 보내기" (spec/feedback.md). 로그인한 사용자(관리자 제외) 화면에 둔다.
// 누르면 페이지를 옮기지 않고 그 자리에 의견 창이 열려서, 지금 보던 화면 주소가 함께 저장된다.
export function FeedbackFab() {
  const t = useTranslations('feedback');
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed right-6 bottom-6 z-30 hidden h-11 items-center gap-2 rounded-control border border-neutral-200 bg-neutral-0 px-4 text-sm font-medium text-neutral-900 transition-colors hover:border-neutral-300 hover:bg-neutral-50 md:inline-flex"
      >
        <MessageSquarePlus aria-hidden size={16} strokeWidth={1.5} />
        {t('fab')}
      </button>
      <SendFeedbackDialog isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
