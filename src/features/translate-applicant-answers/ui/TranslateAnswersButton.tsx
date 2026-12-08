'use client';

import { Languages } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { translateApplicantAnswers } from '../api/translateApplicantAnswers.action';
import { TRANSLATION_ENABLED } from '@/shared/config/features';

interface Props {
  applicationId: string;
  isTranslated: boolean;
  /** 번역문이 도착하면 (답변 순서 → 번역문), 원문으로 돌아가면 null */
  onTranslated: (translations: Record<number, string> | null) => void;
}

// 지원서 답변 위의 "번역 보기 / 원문 보기" (spec/language.md). 한 번 받은 번역문은 다시 요청하지 않는다.
function TranslateAnswersButtonInner({ applicationId, isTranslated, onTranslated }: Props) {
  const t = useTranslations('applicants.translate');
  const locale = useLocale();
  const [cached, setCached] = useState<Record<number, string> | null>(null);
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  function toggle() {
    if (isTranslated) return onTranslated(null);
    if (cached) return onTranslated(cached);
    startTransition(async () => {
      const result = await translateApplicantAnswers(applicationId, locale);
      if (result.ok) {
        setCached(result.data.translations);
        setError('');
        onTranslated(result.data.translations);
      } else setError(result.message);
    });
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={isPending}
        aria-pressed={isTranslated}
        className="inline-flex h-8 items-center gap-1.5 rounded-control px-2 text-sm text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-60"
      >
        <Languages aria-hidden size={16} strokeWidth={1.5} />
        {isTranslated ? t('showOriginal') : isPending ? t('translating') : t('show')}
      </button>
      {isTranslated && <p className="px-2 text-xs text-neutral-500">{t('notice')}</p>}
      {error && (
        <p role="alert" className="px-2 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

// 번역은 MVP 이후 (TRANSLATION_ENABLED). 꺼져 있으면 버튼을 그리지 않는다.
export function TranslateAnswersButton(props: Props) {
  return TRANSLATION_ENABLED ? <TranslateAnswersButtonInner {...props} /> : null;
}
