'use client';

import { useTranslations } from 'next-intl';

import type { BrandIdentity } from '@/entities/collaboration';
import { Dialog } from '@/shared/ui';

import { BrandIdentityForm } from './BrandIdentityForm';

interface Props {
  isOpen: boolean;
  orgSlug: string;
  orgName: string;
  onSaved: (identity: BrandIdentity) => void;
  onClose: () => void;
}

// 선정할 때 브랜드 신원정보가 없으면 뜨는 입력 창. 크리에이터가 동의하기 전에 보는 정보라서 선정 전에 꼭 필요하다.
// 창은 열 때마다 새로 시작한다 (닫으면 폼을 지운다).
export function BrandIdentityDialog({ isOpen, orgSlug, orgName, onSaved, onClose }: Props) {
  const t = useTranslations('brandIdentity');
  return (
    <Dialog isOpen={isOpen} onClose={onClose} title={t('title')} closeLabel={t('close')}>
      {isOpen && (
        <BrandIdentityForm
          orgSlug={orgSlug}
          orgName={orgName}
          onSaved={onSaved}
          onCancel={onClose}
        />
      )}
    </Dialog>
  );
}
