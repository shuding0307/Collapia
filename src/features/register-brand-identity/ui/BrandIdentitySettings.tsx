'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import type { BrandIdentity } from '@/entities/collaboration';

import { BrandIdentityForm } from './BrandIdentityForm';

interface Props {
  orgSlug: string;
  orgName: string;
  initial: BrandIdentity | null;
}

// 브랜드 설정의 신원정보 칸: 미리 입력해 두면 선정할 때 묻지 않는다.
export function BrandIdentitySettings({ orgSlug, orgName, initial }: Props) {
  const t = useTranslations('brandIdentity');
  const [isSaved, setIsSaved] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <BrandIdentityForm
        orgSlug={orgSlug}
        orgName={orgName}
        initial={initial}
        submitLabel={t('save')}
        onSaved={() => setIsSaved(true)}
      />
      {isSaved && (
        <p role="status" className="text-sm text-success">
          {t('saved')}
        </p>
      )}
    </div>
  );
}
