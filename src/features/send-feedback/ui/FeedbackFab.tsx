'use client';

import { MessageSquarePlus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { usePathname } from '@/shared/i18n';
import { cn } from '@/shared/lib';

import { SendFeedbackDialog } from './SendFeedbackDialog';

// PC 오른쪽 아래 (모바일은 프로필 메뉴에서 연다) "의견 보내기" (spec/feedback.md). 로그인한 사용자(관리자 제외) 화면에 둔다.
// 누르면 페이지를 옮기지 않고 그 자리에 의견 창이 열려서, 지금 보던 화면 주소가 함께 저장된다.
// 채팅방 입력창, 공고 등록(07)·지원(10) 하단 제출 버튼을 가리지 않게 그 화면에서는 위로 올린다.
const RAISED_PATHS = [/^\/messages\/[^/]+$/, /^\/studio\/jobs\/new$/, /^\/jobs\/[^/]+\/apply$/];

export function FeedbackFab() {
  const t = useTranslations('feedback');
  const pathname = usePathname();
  const isRaised = RAISED_PATHS.some((pattern) => pattern.test(pathname));
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={cn(
          'fixed right-6 z-30 hidden h-11 items-center gap-2 rounded-control border border-neutral-200 bg-neutral-0 px-4 text-sm font-medium text-neutral-900 transition-colors hover:border-neutral-300 hover:bg-neutral-50 md:inline-flex',
          isRaised ? 'bottom-24' : 'bottom-6',
        )}
      >
        <MessageSquarePlus aria-hidden size={16} strokeWidth={1.5} />
        {t('fab')}
      </button>
      <SendFeedbackDialog isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
