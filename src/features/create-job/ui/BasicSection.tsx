'use client';

import { useTranslations } from 'next-intl';

import { JOB_TYPES } from '@/entities/job';
import { Chip, Field, FieldGroup, Input, Select } from '@/shared/ui';

import type { PostingOrg } from '../model/draft';
import { JOB_LIMITS } from '../model/draft';

import { FormSection } from './FormSection';
import type { SectionProps } from './section-types';

interface Props extends SectionProps {
  orgs: PostingOrg[];
  /** 매니저가 올리면 공고에 "브랜드 · 담당 매니저 이름"으로 함께 표시된다 */
  managerName: string | null;
}

// 1. 브랜드 · 기본 정보: 브랜드(연결된 브랜드 중 선택, 인증 여부 표시), 공고 제목, 공고 유형.
export function BasicSection({ draft, errors, onChange, orgs, managerName, locks }: Props) {
  const t = useTranslations('jobCreate.basic');
  const tJob = useTranslations('job');
  const selected = orgs.find((org) => org.id === draft.orgId);

  return (
    <FormSection id="job-basic" number={1} title={t('title')}>
      <div className="grid gap-4 md:grid-cols-2">
        <Field
          label={t('brand')}
          htmlFor="job-org"
          error={errors.orgId}
          hint={locks ? t('lockedAfterPublish') : undefined}
          isRequired
        >
          <Select
            id="job-org"
            value={draft.orgId}
            disabled={Boolean(locks)}
            onChange={(event) => onChange({ orgId: event.target.value })}
          >
            <option value="">{t('brandPlaceholder')}</option>
            {orgs.map((org) => (
              <option key={org.id} value={org.id}>
                {org.isVerified ? `${org.name} · ${t('verified')}` : org.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t('jobTitle')} htmlFor="job-title" error={errors.title} isRequired>
          <Input
            id="job-title"
            value={draft.title}
            maxLength={JOB_LIMITS.title}
            placeholder={t('jobTitlePlaceholder')}
            onChange={(event) => onChange({ title: event.target.value })}
          />
        </Field>
      </div>
      {selected && (
        <p className="text-sm text-neutral-600">
          {t('displayedAs')}{' '}
          <strong className="font-semibold text-neutral-900">
            {managerName
              ? `${selected.name} · ${tJob('manager', { name: managerName })}`
              : selected.name}
          </strong>
        </p>
      )}
      <FieldGroup legend={t('jobType')}>
        <div className="flex flex-wrap gap-2">
          {JOB_TYPES.map((type) => (
            <Chip
              key={type}
              type="radio"
              name="job-type"
              label={t(`jobTypes.${type}`)}
              checked={draft.jobType === type}
              disabled={Boolean(locks)}
              onChange={() => onChange({ jobType: type })}
            />
          ))}
        </div>
      </FieldGroup>
    </FormSection>
  );
}
