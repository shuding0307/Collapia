import { getTranslations } from 'next-intl/server';

import { PRIVACY_KO } from '../config/privacy.ko';
import { LegalDocumentView } from './LegalDocumentView';

// 개인정보 처리방침 (docs/legal/privacy.md). 가입 동의의 #overseas · #marketing 앵커가 이 본문을 가리킨다.
export async function PrivacyPage() {
  const t = await getTranslations('legal');
  return <LegalDocumentView title={t('privacyTitle')} document={PRIVACY_KO} />;
}
