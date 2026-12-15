'use client';

import { useTranslations } from 'next-intl';

import type { AdminJob, AdminJobLang, AdminJobLangVersion } from '@/entities/admin';

import { LangVersionBlock } from './LangVersionBlock';

interface Props {
  job: Pick<AdminJob, 'id' | 'status' | 'versions'>;
  onSaved: (lang: AdminJobLang, version: AdminJobLangVersion | null) => void;
}

const LANGS: readonly AdminJobLang[] = ['en', 'ko'];

// A3 공고 상세의 "공고 글 언어": 영어 · 한국어 버전을 나란히 보여준다. 회사가 한 언어만 썼으면
// 운영팀이 다른 언어로 직접 번역해 올린다 (2026-12-15). 회사가 쓴 버전은 보기만 한다. 임시저장 공고는 게시 뒤에.
export function JobTranslationPanel({ job, onSaved }: Props) {
  const t = useTranslations('adminJobs.translation');

  return (
    <section aria-labelledby="job-translation" className="flex flex-col gap-3">
      <h3 id="job-translation" className="text-sm font-medium text-neutral-900">
        {t('title')}
      </h3>
      {job.status === 'draft' && <p className="text-sm text-neutral-600">{t('draft')}</p>}
      {LANGS.map((lang) => {
        const other = job.versions[lang === 'en' ? 'ko' : 'en'];
        return (
          <LangVersionBlock
            key={lang}
            jobId={job.id}
            lang={lang}
            version={job.versions[lang]}
            original={other}
            canTranslate={job.status !== 'draft' && job.versions[lang]?.source !== 'brand'}
            onSaved={(version) => onSaved(lang, version)}
          />
        );
      })}
    </section>
  );
}
