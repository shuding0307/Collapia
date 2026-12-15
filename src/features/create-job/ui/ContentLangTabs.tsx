'use client';

import { useTranslations } from 'next-intl';

import { ButtonTabs } from '@/shared/ui';

import type { JobContentLang, JobDraft } from '../model/draft';

interface Props {
  value: JobContentLang;
  onChange: (lang: JobContentLang) => void;
  draft: Pick<JobDraft, 'titleKo' | 'briefKo'>;
  errors: Record<string, string>;
}

// 공고 글(제목·브리프) 언어 탭: English(필수) | 한국어(선택). 제목 칸과 브리프 칸 위에 같은 탭이 있고 둘이 함께 바뀐다.
// 보이지 않는 탭에 오류가 있으면 탭 이름 옆에 표시해서 놓치지 않게 한다.
export function ContentLangTabs({ value, onChange, draft, errors }: Props) {
  const t = useTranslations('jobCreate.contentLang');
  const hasEnError = Boolean(errors.title || errors.brief);
  const hasKoError = Boolean(errors.titleKo || errors.briefKo);
  const isKoFilled = draft.titleKo.trim() !== '' || draft.briefKo.trim() !== '';

  return (
    <div className="flex flex-col gap-2">
      <ButtonTabs<JobContentLang>
        label={t('label')}
        value={value}
        onChange={onChange}
        items={[
          {
            value: 'en',
            label: (
              <>
                {t('en')}
                {hasEnError && value !== 'en' && (
                  <span className="text-danger">{t('hasError')}</span>
                )}
              </>
            ),
          },
          {
            value: 'ko',
            label: (
              <>
                {t('ko')}
                {hasKoError && value !== 'ko' ? (
                  <span className="text-danger">{t('hasError')}</span>
                ) : (
                  isKoFilled && <span className="opacity-70">{t('filled')}</span>
                )}
              </>
            ),
          },
        ]}
      />
      <p className="text-xs text-neutral-500">{value === 'en' ? t('enHint') : t('koHint')}</p>
    </div>
  );
}
