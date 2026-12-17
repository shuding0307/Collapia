'use client';

import { useTranslations } from 'next-intl';

import { ButtonTabs } from '@/shared/ui';

import { JOB_CONTENT_LANGS, type JobContentLang, type JobDraft } from '../model/draft';

interface Props {
  value: JobContentLang;
  onChange: (lang: JobContentLang) => void;
  draft: Pick<JobDraft, 'title' | 'brief' | 'titleKo' | 'briefKo'>;
  errors: Record<string, string>;
}

// 공고 글(제목·브리프) 언어 탭: English | 한국어 (하나 이상, 둘 다 써도 된다). 제목 칸과 브리프 칸 위에 같은 탭이 있고 둘이 함께 바뀐다.
// 쓴 언어에는 "작성됨", 보이지 않는 탭에 오류가 있으면 "확인 필요"를 붙여 놓치지 않게 한다.
export function ContentLangTabs({ value, onChange, draft, errors }: Props) {
  const t = useTranslations('jobCreate.contentLang');
  const hasError = {
    en: Boolean(errors.title || errors.brief),
    ko: Boolean(errors.titleKo || errors.briefKo),
  };
  const isFilled = {
    en: draft.title.trim() !== '' || draft.brief.trim() !== '',
    ko: draft.titleKo.trim() !== '' || draft.briefKo.trim() !== '',
  };
  const labelOf = (lang: JobContentLang) => (
    <>
      {t(lang)}
      {hasError[lang] && value !== lang ? (
        <span className="text-danger">{t('hasError')}</span>
      ) : (
        isFilled[lang] && <span className="opacity-70">{t('filled')}</span>
      )}
    </>
  );

  return (
    <div className="flex flex-col gap-2">
      <ButtonTabs<JobContentLang>
        label={t('label')}
        value={value}
        onChange={onChange}
        items={JOB_CONTENT_LANGS.map((lang) => ({ value: lang, label: labelOf(lang) }))}
      />
      <p className="text-xs text-neutral-500">{t('hint')}</p>
    </div>
  );
}
