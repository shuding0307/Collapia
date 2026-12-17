import { getLocale, getTranslations } from 'next-intl/server';

import { Notice, PageContainer, PageHeader } from '@/shared/ui';

import type { LegalDocument } from '../model/types';
import { LegalBlockView } from './LegalBlockView';
import { LegalSectionView } from './LegalSectionView';
import { LegalToc } from './LegalToc';

interface Props {
  title: string;
  document: LegalDocument;
}

// 약관 · 처리방침 공통 화면. 본문은 한국어만 있어서, 영어 화면에서는 한국어본이 기준이라는 안내를 덧붙인다.
export async function LegalDocumentView({ title, document }: Props) {
  const [t, locale] = await Promise.all([getTranslations('legal'), getLocale()]);

  return (
    <PageContainer size="medium" className="flex flex-col gap-8">
      <PageHeader title={title} description={t('version', { version: document.version })} />
      {document.status === 'draft' && (
        <Notice tone="warning" title={t('draftTitle')}>
          {t('draftBody')}
        </Notice>
      )}
      {locale !== 'ko' && <Notice>{t('koreanOnly')}</Notice>}
      <div lang="ko" className="flex flex-col gap-10 text-sm leading-relaxed text-neutral-700">
        {document.intro.map((block, index) => (
          <LegalBlockView key={index} block={block} />
        ))}
        <LegalToc label={t('toc')} sections={document.sections} />
        {document.sections.map((section) => (
          <LegalSectionView key={section.id} section={section} />
        ))}
      </div>
    </PageContainer>
  );
}
