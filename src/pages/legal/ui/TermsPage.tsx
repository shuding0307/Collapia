import { getTranslations } from 'next-intl/server';

import { TERMS_KO } from '../config/terms.ko';
import { LegalDocumentView } from './LegalDocumentView';

// 이용약관 (docs/legal/terms.md). 가입 동의 · 사이트 하단에서 연결된다.
export async function TermsPage() {
  const t = await getTranslations('legal');
  return <LegalDocumentView title={t('termsTitle')} document={TERMS_KO} />;
}
