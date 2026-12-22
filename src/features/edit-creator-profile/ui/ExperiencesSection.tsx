'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { toSocialHandle, type CreatorProfile } from '@/entities/creator';
import { Button, Checkbox, Field, FieldGroup, Input, ProfileSection, Textarea } from '@/shared/ui';
import { useSectionSave } from '@/shared/lib';

import { saveExperiences } from '../api/updateCreatorProfile.action';
import { LIMITS, type ExperienceInput, type SocialAccountInput } from '../model/validate';

interface Props {
  profile: CreatorProfile;
  /** 경험에 연결할 수 있는 내 SNS 계정 (계정 섹션에서 고친 내용이 바로 반영된다) */
  accounts: SocialAccountInput[];
  /** SNS 계정을 저장하면서 새로 생긴 실제 id (임시 id → 실제 id) */
  accountIdMap: Record<string, string>;
}

// 경험: 회사, 프로젝트, 기간(월 단위), 설명, 이 경험에 쓴 SNS 계정 연결 (최대 30개).
export function ExperiencesSection({ profile, accounts, accountIdMap }: Props) {
  const t = useTranslations('editProfile.experience');
  const [experiences, setExperiences] = useState<ExperienceInput[]>(
    profile.experiences.map((experience) => ({
      id: experience.id,
      companyName: experience.companyName,
      projectName: experience.projectName,
      startMonth: experience.startMonth,
      endMonth: experience.endMonth ?? '',
      isCurrent: experience.isCurrent,
      description: experience.description,
      socialAccountIds: experience.socialAccountIds,
    })),
  );
  // 계정 섹션에서 임시 id 가 실제 id 로 바뀌면 이미 골라 둔 연결도 따라 바꾼다.
  const [appliedIdMap, setAppliedIdMap] = useState(accountIdMap);
  if (appliedIdMap !== accountIdMap) {
    setAppliedIdMap(accountIdMap);
    setExperiences((prev) =>
      prev.map((item) => ({
        ...item,
        socialAccountIds: item.socialAccountIds.map((id) => accountIdMap[id] ?? id),
      })),
    );
  }
  const form = useSectionSave(
    () => saveExperiences(experiences),
    ({ idMap }, { rebase }) => {
      setExperiences((prev) => prev.map((item) => ({ ...item, id: idMap[item.id] ?? item.id })));
      // 임시 id 가 실제 id 로 바뀐 값을 새 기준으로 잡는다 (사용자가 고친 게 아니다)
      rebase();
    },
    experiences,
  );

  function patch(id: string, change: Partial<ExperienceInput>) {
    setExperiences((prev) => prev.map((item) => (item.id === id ? { ...item, ...change } : item)));
    form.reset();
  }

  return (
    <ProfileSection
      id="profile-experience"
      title={t('title')}
      description={t('description')}
      action={
        <Button
          size="sm"
          disabled={experiences.length >= LIMITS.experienceMax}
          onClick={() =>
            setExperiences((prev) => [
              ...prev,
              {
                id: `new-${crypto.randomUUID()}`,
                companyName: '',
                projectName: '',
                startMonth: '',
                endMonth: '',
                isCurrent: false,
                description: '',
                socialAccountIds: [],
              },
            ])
          }
        >
          {t('add')}
        </Button>
      }
      save={{
        onSave: form.save,
        isPending: form.isPending,
        isDirty: form.isDirty,
        status: form.status,
        message: form.message,
      }}
    >
      {form.fieldErrors.experiences && (
        <p role="alert" className="text-sm text-danger">
          {form.fieldErrors.experiences}
        </p>
      )}
      {experiences.length === 0 && <p className="text-sm text-neutral-500">{t('empty')}</p>}
      {experiences.map((experience, index) => {
        const key = `experiences.${index}`;
        const errors = form.fieldErrors;
        return (
          <div
            key={experience.id}
            className="flex flex-col gap-4 rounded-card border border-neutral-200 p-4"
          >
            <div className="grid gap-3 md:grid-cols-2">
              <Field
                label={t('company')}
                htmlFor={`exp-company-${experience.id}`}
                error={errors[`${key}.companyName`]}
                isRequired
              >
                <Input
                  id={`exp-company-${experience.id}`}
                  value={experience.companyName}
                  maxLength={LIMITS.companyName}
                  onChange={(event) => patch(experience.id, { companyName: event.target.value })}
                />
              </Field>
              <Field
                label={t('project')}
                htmlFor={`exp-project-${experience.id}`}
                error={errors[`${key}.projectName`]}
              >
                <Input
                  id={`exp-project-${experience.id}`}
                  value={experience.projectName}
                  maxLength={LIMITS.projectName}
                  onChange={(event) => patch(experience.id, { projectName: event.target.value })}
                />
              </Field>
              <Field
                label={t('start')}
                htmlFor={`exp-start-${experience.id}`}
                error={errors[`${key}.startMonth`]}
                isRequired
              >
                <Input
                  id={`exp-start-${experience.id}`}
                  type="month"
                  value={experience.startMonth}
                  onChange={(event) => patch(experience.id, { startMonth: event.target.value })}
                />
              </Field>
              <Field
                label={t('end')}
                htmlFor={`exp-end-${experience.id}`}
                error={errors[`${key}.endMonth`]}
              >
                <div className="flex flex-col gap-2">
                  <Input
                    id={`exp-end-${experience.id}`}
                    type="month"
                    value={experience.endMonth}
                    disabled={experience.isCurrent}
                    onChange={(event) => patch(experience.id, { endMonth: event.target.value })}
                  />
                  <Checkbox
                    label={t('current')}
                    checked={experience.isCurrent}
                    onChange={() => patch(experience.id, { isCurrent: !experience.isCurrent })}
                  />
                </div>
              </Field>
            </div>
            <Field
              label={t('descriptionLabel')}
              htmlFor={`exp-desc-${experience.id}`}
              error={errors[`${key}.description`]}
              hint={t('descriptionCount', {
                count: experience.description.length,
                max: LIMITS.experienceDescription,
              })}
            >
              <Textarea
                id={`exp-desc-${experience.id}`}
                rows={3}
                value={experience.description}
                maxLength={LIMITS.experienceDescription}
                onChange={(event) => patch(experience.id, { description: event.target.value })}
              />
            </Field>
            {accounts.length > 0 && (
              <FieldGroup
                legend={t('accounts')}
                hint={t('accountsHint', { max: LIMITS.experienceAccountsMax })}
              >
                <div className="flex flex-col gap-2">
                  {accounts.map((account) => (
                    <Checkbox
                      key={account.id}
                      label={account.label || toSocialHandle(account.url) || t('unnamedAccount')}
                      checked={experience.socialAccountIds.includes(account.id)}
                      onChange={() =>
                        patch(experience.id, {
                          socialAccountIds: experience.socialAccountIds.includes(account.id)
                            ? experience.socialAccountIds.filter((id) => id !== account.id)
                            : [...experience.socialAccountIds, account.id],
                        })
                      }
                    />
                  ))}
                </div>
                {errors[`${key}.socialAccountIds`] && (
                  <p role="alert" className="text-xs text-danger">
                    {errors[`${key}.socialAccountIds`]}
                  </p>
                )}
              </FieldGroup>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="self-end"
              onClick={() => {
                setExperiences((prev) => prev.filter((item) => item.id !== experience.id));
                form.reset();
              }}
            >
              {t('remove')}
            </Button>
          </div>
        );
      })}
    </ProfileSection>
  );
}
