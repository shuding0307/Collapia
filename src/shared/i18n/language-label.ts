import { useTranslations } from 'next-intl';

import { isLanguageCode, type LanguageCode } from '../config/languages';

/** 저장된 사용 언어 값 하나를 화면 글자로 바꾼다 */
export type LanguageLabel = (value: string) => string;

// 목록에 있는 코드는 메시지로 번역하고, 사용자가 직접 입력한 언어는 원문 그대로 보여 준다.
// (Intl.DisplayNames 는 코드가 아닌 글자에서 오류가 나므로 쓰지 않는다)
export function toLanguageLabel(translate: (code: LanguageCode) => string): LanguageLabel {
  return (value) => (isLanguageCode(value) ? translate(value) : value);
}

// 클라이언트 컴포넌트와 async 가 아닌 서버 컴포넌트용. async 서버 컴포넌트는
// getTranslations('languageNames') 결과를 toLanguageLabel 에 넘긴다.
export function useLanguageLabel(): LanguageLabel {
  const t = useTranslations('languageNames');
  return toLanguageLabel((code) => t(code));
}
