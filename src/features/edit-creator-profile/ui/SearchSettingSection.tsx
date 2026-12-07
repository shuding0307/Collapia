'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import type { CreatorProfile } from '@/entities/creator';
import { Checkbox } from '@/shared/ui';

import { saveSearchSetting } from '../api/updateCreatorProfile.action';
import { useSectionSave } from '../model/useSectionSave';

import { ProfileSection } from './ProfileSection';

interface Props {
  profile: CreatorProfile;
}

// 설정: 검색엔진에 내 프로필 노출 (기본 켜짐, 기본 정보만 노출. policy/crawling).
export function SearchSettingSection({ profile }: Props) {
  const t = useTranslations('editProfile.settings');
  const [isIndexable, setIsIndexable] = useState(profile.searchIndexable);
  const form = useSectionSave(() => saveSearchSetting(isIndexable));

  return (
    <ProfileSection
      id="profile-settings"
      title={t('title')}
      save={{
        onSave: form.save,
        isPending: form.isPending,
        status: form.status,
        message: form.message,
      }}
    >
      <Checkbox
        label={t('searchIndexable')}
        description={t('searchIndexableHint')}
        checked={isIndexable}
        onChange={() => {
          setIsIndexable((prev) => !prev);
          form.reset();
        }}
      />
    </ProfileSection>
  );
}
