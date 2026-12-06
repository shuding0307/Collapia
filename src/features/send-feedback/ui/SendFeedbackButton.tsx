'use client';

import { MessageSquarePlus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@/shared/ui';

import { SendFeedbackDialog } from './SendFeedbackDialog';

// "내가 보낸 의견" 화면 위쪽의 의견 보내기 버튼 (모바일에서 의견을 보내는 길).
export function SendFeedbackButton() {
  const t = useTranslations('sendFeedback');
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button variant="primary" onClick={() => setIsOpen(true)}>
        <MessageSquarePlus aria-hidden size={16} strokeWidth={1.5} />
        {t('open')}
      </Button>
      <SendFeedbackDialog isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
