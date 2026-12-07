'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Link } from '@/shared/i18n';
import { buttonStyles, ResultPanel } from '@/shared/ui';

import { CreatorPreRegisterForm } from './CreatorPreRegisterForm';

type Outcome = { kind: 'registered' | 'duplicate'; email: string };

// 폼과 보낸 뒤 결과(완료 · 이미 신청됨)를 바꿔 보여 준다.
export function CreatorPreRegister() {
  const t = useTranslations('preRegister');
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  if (!outcome) {
    return <CreatorPreRegisterForm onDone={(kind, email) => setOutcome({ kind, email })} />;
  }
  const isDuplicate = outcome.kind === 'duplicate';
  return (
    <ResultPanel
      tone={isDuplicate ? 'info' : 'success'}
      title={t(isDuplicate ? 'result.duplicateTitle' : 'result.registeredTitle')}
      description={t(isDuplicate ? 'result.duplicateDescription' : 'result.registeredDescription', {
        email: outcome.email,
      })}
      action={
        <Link href="/" className={buttonStyles()}>
          {t('backToLanding')}
        </Link>
      }
    />
  );
}
