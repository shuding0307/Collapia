'use client';

import { useTranslations } from 'next-intl';

import { JOB_TYPES } from '@/entities/job';
import { Chip, Field, FieldGroup, Input, Select } from '@/shared/ui';

import type { PostingOrg } from '../model/draft';
import { isContentRequired, JOB_LIMITS } from '../model/draft';

import { ContentLangTabs } from './ContentLangTabs';
import { FormSection } from './FormSection';
import type { ContentLangProps, SectionProps } from './section-types';

interface Props extends SectionProps, ContentLangProps {
  orgs: PostingOrg[];
  /** 매니저가 올리면 공고에 "브랜드 · 담당 매니저 이름"으로 함께 표시된다 */
  managerName: string | null;
  /** 게시한 공고를 고칠 때는 브랜드를 바꿀 수 없다 */
  isOrgLocked?: boolean;
}

// 1. 브랜드 · 기본 정보: 브랜드(연결된 브랜드 중 선택, 인증 여부 표시), 공고 제목, 공고 유형.
export function BasicSection({
  draft,
  errors,
  onChange,
  orgs,
  managerName,
  isOrgLocked = false,
  contentLang,
  onContentLangChange,
}: Props) {
  const t = useTranslations('jobCreate.basic');
  const tJob = useTranslations('job');
  const selected = orgs.find((org) => org.id === draft.orgId);
  const isKo = contentLang === 'ko';

  return (
    <FormSection id="job-basic" number={1} title={t('title')}>
      <Field label={t('brand')} htmlFor="job-org" error={errors.orgId} isRequired>
        <Select
          id="job-org"
          value={draft.orgId}
          disabled={isOrgLocked}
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
      <div className="flex flex-col gap-3">
        <ContentLangTabs
          value={contentLang}
          onChange={onContentLangChange}
          draft={draft}
          errors={errors}
        />
        {/* 언어마다 칸을 따로 둔다 (key 로 바꿔 끼워 입력 상태가 섞이지 않게) */}
        <Field
          key={contentLang}
          label={isKo ? t('jobTitleKo') : t('jobTitle')}
          htmlFor="job-title"
          error={isKo ? errors.titleKo : errors.title}
          isRequired={isContentRequired(draft, contentLang)}
        >
          <Input
            id="job-title"
            lang={contentLang}
            value={isKo ? draft.titleKo : draft.title}
            maxLength={JOB_LIMITS.title}
            placeholder={isKo ? t('jobTitlePlaceholderKo') : t('jobTitlePlaceholder')}
            onChange={(event) =>
              onChange(isKo ? { titleKo: event.target.value } : { title: event.target.value })
            }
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
      <FieldGroup legend={t('jobType')} isRequired>
        <div className="flex flex-wrap gap-2">
          {JOB_TYPES.map((type) => (
            <Chip
              key={type}
              type="radio"
              name="job-type"
              label={t(`jobTypes.${type}`)}
              checked={draft.jobType === type}
              onChange={() => onChange({ jobType: type })}
            />
          ))}
        </div>
      </FieldGroup>
    </FormSection>
  );
}
