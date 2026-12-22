'use client';

import { Languages } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { createContext, useContext, useState } from 'react';
import { TRANSLATION_ENABLED } from '@/shared/config/features';

interface TranslationState {
  isTranslated: boolean;
  toggle: () => void;
}

const TranslationContext = createContext<TranslationState>({
  isTranslated: false,
  toggle: () => {},
});

// 공고 제목·브리프의 "번역 보기 / 원문 보기" 상태를 한 곳에서 들고 있는다 (spec/language.md).
export function JobTranslationProvider({ children }: { children: React.ReactNode }) {
  const [isTranslated, setIsTranslated] = useState(false);
  return (
    <TranslationContext value={{ isTranslated, toggle: () => setIsTranslated((prev) => !prev) }}>
      {children}
    </TranslationContext>
  );
}

function TranslateToggleButtonInner() {
  const t = useTranslations('jobDetail.translate');
  const { isTranslated, toggle } = useContext(TranslationContext);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={isTranslated}
      className="inline-flex h-8 items-center gap-1.5 self-start rounded-control px-2 text-sm text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
    >
      <Languages aria-hidden size={16} strokeWidth={1.5} />
      {isTranslated ? t('showOriginal') : t('show')}
    </button>
  );
}

interface TextProps {
  original: string;
  originalLang: string;
  translated: string;
  translatedLang: string;
  className?: string;
}

// 번역 중이면 번역문, 아니면 원문. 읽어 주는 도구가 언어를 알도록 lang 을 바꾼다.
export function TranslatableText({
  original,
  originalLang,
  translated,
  translatedLang,
  className,
}: TextProps) {
  const { isTranslated } = useContext(TranslationContext);
  return (
    <span lang={isTranslated ? translatedLang : originalLang} className={className}>
      {isTranslated ? translated : original}
    </span>
  );
}

// 번역은 MVP 이후 (TRANSLATION_ENABLED). 꺼져 있으면 버튼을 그리지 않는다.
export function TranslateToggleButton() {
  return TRANSLATION_ENABLED ? <TranslateToggleButtonInner /> : null;
}

interface AdminTranslatedProps {
  /** 운영팀이 번역해 채운 글 (기본으로 보인다) */
  translated: string;
  translatedLang: string;
  /** 브랜드가 쓴 원문 */
  original: string;
  originalLang: string;
  className?: string;
}

// 운영팀이 번역한 글은 기본으로 보여 주고, "원문 보기"를 누르면 브랜드가 쓴 원문으로 바꾼다 (JobTranslationProvider 의 같은 상태를 쓴다).
export function AdminTranslatedText({
  translated,
  translatedLang,
  original,
  originalLang,
  className,
}: AdminTranslatedProps) {
  const { isTranslated: isOriginal } = useContext(TranslationContext);
  return (
    <span lang={isOriginal ? originalLang : translatedLang} className={className}>
      {isOriginal ? original : translated}
    </span>
  );
}

// 작은 "원문 보기 / 번역 보기" 버튼. 운영팀이 번역한 공고에만 둔다.
export function ShowOriginalButton() {
  const t = useTranslations('jobDetail.adminTranslated');
  const { isTranslated: isOriginal, toggle } = useContext(TranslationContext);
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={isOriginal}
      className="inline-flex items-center gap-1 self-start text-xs text-neutral-500 underline underline-offset-2 transition-colors hover:text-neutral-900"
    >
      <Languages aria-hidden size={14} strokeWidth={1.5} />
      {isOriginal ? t('showTranslation') : t('showOriginal')}
    </button>
  );
}
