'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { translateMessage } from '../api/translateMessage.action';
import { TRANSLATION_ENABLED } from '@/shared/config/features';

interface Props {
  conversationId: string;
  messageId: string;
  /** 번역문이 도착하면 말풍선 아래에 보여줄 자리 */
  onTranslated: (text: string | null) => void;
  isTranslated: boolean;
}

// 상대 메시지 아래 작은 "번역 보기" 링크. 누르면 번역문이 펼쳐지고 "번역됨 · 원문 보기"로 바뀐다 (spec/language.md).
function TranslateMessageInner({ conversationId, messageId, onTranslated, isTranslated }: Props) {
  const t = useTranslations('chat.translate');
  const locale = useLocale();
  const [error, setError] = useState('');
  const [cached, setCached] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function toggle() {
    if (isTranslated) {
      onTranslated(null);
      return;
    }
    if (cached) {
      onTranslated(cached);
      return;
    }
    startTransition(async () => {
      const result = await translateMessage(conversationId, messageId, locale);
      if (result.ok) {
        setCached(result.data.text);
        setError('');
        onTranslated(result.data.text);
      } else setError(result.message);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        disabled={isPending}
        className="underline underline-offset-2 hover:text-neutral-900"
      >
        {isTranslated ? t('translatedShowOriginal') : isPending ? t('translating') : t('show')}
      </button>
      {error && (
        <span role="alert" className="text-danger">
          {error}
        </span>
      )}
    </>
  );
}

// 번역은 MVP 이후 (TRANSLATION_ENABLED). 꺼져 있으면 버튼을 그리지 않는다.
export function TranslateMessage(props: Props) {
  return TRANSLATION_ENABLED ? <TranslateMessageInner {...props} /> : null;
}
