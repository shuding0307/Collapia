'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import {
  SOCIAL_PLATFORMS,
  toSocialHandle,
  type CreatorProfile,
  type SocialPlatform,
} from '@/entities/creator';
import { Button, Field, Input, ProfileSection, Textarea } from '@/shared/ui';
import { useSectionSave } from '@/shared/lib';

import { saveSocialAccounts } from '../api/updateCreatorProfile.action';
import { LIMITS, type SocialAccountInput } from '../model/validate';

interface Props {
  profile: CreatorProfile;
  /** 계정이 바뀌면 경험 섹션의 선택지도 바뀌도록 알린다 */
  onAccountsChange: (accounts: SocialAccountInput[], idMap?: Record<string, string>) => void;
}

// SNS 계정: 플랫폼마다 여러 개, 계정마다 이름(30자)과 설명(300자). 핸들을 누르면 해당 SNS 로 이동한다.
export function SocialAccountsSection({ profile, onAccountsChange }: Props) {
  const t = useTranslations('editProfile.sns');
  const tPlatform = useTranslations('job.platform');
  const [accounts, setAccounts] = useState<SocialAccountInput[]>(
    profile.socialAccounts.map(({ id, platform, url, label, description }) => ({
      id,
      platform,
      url,
      label,
      description,
    })),
  );

  const form = useSectionSave(
    () => saveSocialAccounts(accounts),
    ({ idMap }, { rebase }) => {
      if (Object.keys(idMap).length === 0) return;
      const next = accounts.map((account) => ({ ...account, id: idMap[account.id] ?? account.id }));
      setAccounts(next);
      onAccountsChange(next, idMap);
      // 임시 id 가 실제 id 로 바뀐 값을 새 기준으로 잡는다 (사용자가 고친 게 아니다)
      rebase();
    },
    accounts,
  );

  function update(next: SocialAccountInput[]) {
    setAccounts(next);
    onAccountsChange(next);
    form.reset();
  }

  function patch(id: string, change: Partial<SocialAccountInput>) {
    update(accounts.map((account) => (account.id === id ? { ...account, ...change } : account)));
  }

  return (
    <ProfileSection
      id="profile-sns"
      title={t('title')}
      description={t('description')}
      save={{
        onSave: form.save,
        isPending: form.isPending,
        isDirty: form.isDirty,
        status: form.status,
        message: form.message,
      }}
    >
      {SOCIAL_PLATFORMS.map((platform: SocialPlatform) => {
        const list = accounts.filter((account) => account.platform === platform);
        return (
          <fieldset
            key={platform}
            className="flex flex-col gap-3 rounded-card border border-neutral-200 p-4"
          >
            <legend className="px-1 text-sm font-medium text-neutral-900">
              {tPlatform(platform)}
            </legend>
            {list.length === 0 && <p className="text-sm text-neutral-500">{t('none')}</p>}
            {list.map((account) => {
              const index = accounts.findIndex((item) => item.id === account.id);
              const errors = form.fieldErrors;
              return (
                <div
                  key={account.id}
                  className="flex flex-col gap-3 rounded-control bg-neutral-50 p-3"
                >
                  <div className="flex items-start gap-2">
                    <div className="grid flex-1 gap-3 md:grid-cols-[2fr_1fr]">
                      <Field
                        label={t('url')}
                        htmlFor={`sns-url-${account.id}`}
                        error={errors[`accounts.${index}.url`]}
                      >
                        <Input
                          id={`sns-url-${account.id}`}
                          type="url"
                          inputMode="url"
                          value={account.url}
                          placeholder={t(`urlPlaceholder.${platform}`)}
                          onChange={(event) => patch(account.id, { url: event.target.value })}
                        />
                      </Field>
                      <Field
                        label={t('label')}
                        htmlFor={`sns-label-${account.id}`}
                        error={errors[`accounts.${index}.label`]}
                      >
                        <Input
                          id={`sns-label-${account.id}`}
                          value={account.label}
                          maxLength={LIMITS.accountLabel}
                          placeholder={t('labelPlaceholder')}
                          onChange={(event) => patch(account.id, { label: event.target.value })}
                        />
                      </Field>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-6"
                      aria-label={t('removeAccount', {
                        name: account.label || toSocialHandle(account.url),
                      })}
                      onClick={() => update(accounts.filter((item) => item.id !== account.id))}
                    >
                      {t('remove')}
                    </Button>
                  </div>
                  <Field
                    label={t('accountDescription')}
                    htmlFor={`sns-desc-${account.id}`}
                    error={errors[`accounts.${index}.description`]}
                    hint={t('descriptionCount', {
                      count: account.description.length,
                      max: LIMITS.accountDescription,
                    })}
                  >
                    <Textarea
                      id={`sns-desc-${account.id}`}
                      rows={2}
                      value={account.description}
                      maxLength={LIMITS.accountDescription}
                      onChange={(event) => patch(account.id, { description: event.target.value })}
                    />
                  </Field>
                </div>
              );
            })}
            <Button
              size="sm"
              className="self-start"
              onClick={() =>
                update([
                  ...accounts,
                  {
                    id: `new-${crypto.randomUUID()}`,
                    platform,
                    url: '',
                    label: '',
                    description: '',
                  },
                ])
              }
            >
              {t('add', { platform: tPlatform(platform) })}
            </Button>
          </fieldset>
        );
      })}
    </ProfileSection>
  );
}
