'use client';

import { useState } from 'react';

import type { CreatorProfile } from '@/entities/creator';

import type { SocialAccountInput } from '../model/validate';

import { BasicInfoSection } from './BasicInfoSection';
import { ExperiencesSection } from './ExperiencesSection';
import { PortfolioSection } from './PortfolioSection';
import { SearchSettingSection } from './SearchSettingSection';
import { SocialAccountsSection } from './SocialAccountsSection';

interface Props {
  profile: CreatorProfile;
}

// 02 프로필 편집의 오른쪽 섹션들. 경험이 고를 수 있는 SNS 계정은 계정 섹션과 함께 바뀌어야 해서 여기서 들고 있는다.
export function CreatorProfileEditor({ profile }: Props) {
  const [accounts, setAccounts] = useState<SocialAccountInput[]>(
    profile.socialAccounts.map(({ id, platform, url, label, description }) => ({
      id,
      platform,
      url,
      label,
      description,
    })),
  );

  return (
    <div className="flex flex-col gap-6">
      <PortfolioSection profile={profile} />
      <ExperiencesSection profile={profile} accounts={accounts} />
      <BasicInfoSection profile={profile} />
      <SocialAccountsSection profile={profile} onAccountsChange={setAccounts} />
      <SearchSettingSection profile={profile} />
    </div>
  );
}
