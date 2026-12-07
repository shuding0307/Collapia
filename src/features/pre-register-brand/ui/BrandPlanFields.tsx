'use client';

import { useTranslations } from 'next-intl';

import { ChipGroup, Field, Select } from '@/shared/ui';

import {
  BRAND_CREATOR_TYPES,
  EXPECTED_CREATORS,
  MONTHLY_CAMPAIGNS,
  RECRUITING_METHODS,
  type BrandPreRegisterDraft,
  type UpdateBrandDraft,
} from '../model/schema';

import { BrandOtherInput } from './BrandOtherInput';

interface Props {
  draft: BrandPreRegisterDraft;
  errors: Record<string, string>;
  onChange: UpdateBrandDraft;
}

// 모집 계획 (크리에이터 유형 · 예상 인원 · 월 캠페인 수 · 지금 모집 방식).
export function BrandPlanFields({ draft, errors, onChange }: Props) {
  const tFields = useTranslations('preRegister.brand.fields');
  const tBrand = useTranslations('preRegister.brand');

  return (
    <>
      <ChipGroup
        legend={tFields('creatorTypes')}
        name="creatorTypes"
        hint={tFields('creatorTypesHint')}
        isRequired
        options={BRAND_CREATOR_TYPES.map((value) => ({
          value,
          label: tBrand(`creatorType.${value}`),
        }))}
        values={draft.creatorTypes}
        error={errors.creatorTypes}
        onChange={(values) => onChange('creatorTypes', values)}
      />
      {draft.creatorTypes.includes('other') && (
        <BrandOtherInput
          id="pre-brand-creator-types-other"
          label={tFields('creatorTypesOther')}
          placeholder={tFields('otherPlaceholder')}
          value={draft.creatorTypesOther}
          error={errors.creatorTypesOther}
          onChange={(value) => onChange('creatorTypesOther', value)}
        />
      )}
      <div className="grid gap-6 sm:grid-cols-2">
        <Field
          label={tFields('expectedCreators')}
          htmlFor="pre-brand-expected-creators"
          error={errors.expectedCreators}
          isRequired
        >
          <Select
            id="pre-brand-expected-creators"
            value={draft.expectedCreators ?? ''}
            onChange={(event) =>
              onChange(
                'expectedCreators',
                EXPECTED_CREATORS.find((value) => value === event.target.value) ?? null,
              )
            }
          >
            <option value="">{tFields('selectPlaceholder')}</option>
            {EXPECTED_CREATORS.map((value) => (
              <option key={value} value={value}>
                {tBrand(`expectedCreators.${value}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label={tFields('monthlyCampaigns')}
          htmlFor="pre-brand-monthly-campaigns"
          error={errors.monthlyCampaigns}
          isRequired
        >
          <Select
            id="pre-brand-monthly-campaigns"
            value={draft.monthlyCampaigns ?? ''}
            onChange={(event) =>
              onChange(
                'monthlyCampaigns',
                MONTHLY_CAMPAIGNS.find((value) => value === event.target.value) ?? null,
              )
            }
          >
            <option value="">{tFields('selectPlaceholder')}</option>
            {MONTHLY_CAMPAIGNS.map((value) => (
              <option key={value} value={value}>
                {tBrand(`monthlyCampaigns.${value}`)}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <ChipGroup
        legend={tFields('recruitingMethods')}
        name="recruitingMethods"
        hint={tFields('recruitingMethodsHint')}
        isRequired
        options={RECRUITING_METHODS.map((value) => ({
          value,
          label: tBrand(`recruitingMethod.${value}`),
        }))}
        values={draft.recruitingMethods}
        error={errors.recruitingMethods}
        onChange={(values) => onChange('recruitingMethods', values)}
      />
      {draft.recruitingMethods.includes('other') && (
        <BrandOtherInput
          id="pre-brand-recruiting-methods-other"
          label={tFields('recruitingMethodsOther')}
          placeholder={tFields('otherPlaceholder')}
          value={draft.recruitingMethodsOther}
          error={errors.recruitingMethodsOther}
          onChange={(value) => onChange('recruitingMethodsOther', value)}
        />
      )}
    </>
  );
}
