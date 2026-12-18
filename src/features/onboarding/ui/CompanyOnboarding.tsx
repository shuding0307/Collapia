'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { ButtonTabs } from '@/shared/ui';

import { CompanyInfoForm } from './CompanyInfoForm';
import { JoinBrandForm } from './JoinBrandForm';

type Mode = 'create' | 'join';

interface Props {
  defaultCountry: string;
}

// 01-3 회사 가입: 새 브랜드를 만들지, 이미 있는 브랜드에 합류할지 먼저 고른다 (정책: 계정·역할 > 회사 가입).
export function CompanyOnboarding({ defaultCountry }: Props) {
  const t = useTranslations('onboarding.company.mode');
  const [mode, setMode] = useState<Mode>('create');

  return (
    <div className="flex flex-col gap-4">
      <ButtonTabs
        label={t('label')}
        value={mode}
        onChange={setMode}
        items={[
          { value: 'create', label: t('create') },
          { value: 'join', label: t('join') },
        ]}
      />
      {mode === 'create' ? <CompanyInfoForm defaultCountry={defaultCountry} /> : <JoinBrandForm />}
    </div>
  );
}
