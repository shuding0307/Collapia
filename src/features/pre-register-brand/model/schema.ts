import { z } from 'zod';

import { normalizedEmailSchema, websiteUrlSchema } from '@/shared/lib';

export const BRAND_CREATOR_TYPES = [
  'review_unboxing',
  'beauty',
  'fashion',
  'food',
  'tech_app',
  'lifestyle',
  'other',
] as const;
export const EXPECTED_CREATORS = ['1_5', '6_20', '21_50', '50_plus', 'undecided'] as const;
export const MONTHLY_CAMPAIGNS = ['1', '2_3', '4_plus', 'undecided'] as const;
export const RECRUITING_METHODS = [
  'direct_dm',
  'agency',
  'other_platform',
  'none',
  'other',
] as const;

export const BRAND_LIMITS = {
  companyName: 100,
  contactName: 50,
  website: 200,
  otherText: 200,
} as const;

export type BrandCreatorType = (typeof BRAND_CREATOR_TYPES)[number];
export type ExpectedCreators = (typeof EXPECTED_CREATORS)[number];
export type MonthlyCampaigns = (typeof MONTHLY_CAMPAIGNS)[number];
export type RecruitingMethod = (typeof RECRUITING_METHODS)[number];

const otherTextSchema = z.string().trim().max(BRAND_LIMITS.otherText, 'tooLong');

function uniqueEnumList<T extends readonly [string, ...string[]]>(values: T) {
  return z
    .array(z.enum(values, 'required'))
    .min(1, 'required')
    .transform((items) => [...new Set(items)]);
}

// 기업 파트너 사전 신청. 화면과 서버가 같은 스키마로 검사한다 (오류 message 는 코드).
// "기타" 직접 입력은 "기타"를 골랐을 때만 남기고, 비어 있으면 null.
export const brandPreRegisterSchema = z
  .object({
    companyName: z.string().trim().min(1, 'required').max(BRAND_LIMITS.companyName, 'tooLong'),
    contactName: z.string().trim().min(1, 'required').max(BRAND_LIMITS.contactName, 'tooLong'),
    email: normalizedEmailSchema,
    website: websiteUrlSchema(BRAND_LIMITS.website),
    creatorTypes: uniqueEnumList(BRAND_CREATOR_TYPES),
    creatorTypesOther: otherTextSchema,
    expectedCreators: z.enum(EXPECTED_CREATORS, 'required'),
    monthlyCampaigns: z.enum(MONTHLY_CAMPAIGNS, 'required'),
    recruitingMethods: uniqueEnumList(RECRUITING_METHODS),
    recruitingMethodsOther: otherTextSchema,
    privacyConsent: z.literal(true, 'consentRequired'),
    marketingOptIn: z.boolean(),
  })
  .transform((values) => ({
    ...values,
    creatorTypesOther:
      values.creatorTypes.includes('other') && values.creatorTypesOther
        ? values.creatorTypesOther
        : null,
    recruitingMethodsOther:
      values.recruitingMethods.includes('other') && values.recruitingMethodsOther
        ? values.recruitingMethodsOther
        : null,
  }));

export type BrandPreRegisterValues = z.output<typeof brandPreRegisterSchema>;

/** 폼 값 (고르기 전 선택 항목은 null) */
export interface BrandPreRegisterDraft {
  companyName: string;
  contactName: string;
  email: string;
  website: string;
  creatorTypes: BrandCreatorType[];
  creatorTypesOther: string;
  expectedCreators: ExpectedCreators | null;
  monthlyCampaigns: MonthlyCampaigns | null;
  recruitingMethods: RecruitingMethod[];
  recruitingMethodsOther: string;
  privacyConsent: boolean;
  marketingOptIn: boolean;
}

export const EMPTY_BRAND_DRAFT: BrandPreRegisterDraft = {
  companyName: '',
  contactName: '',
  email: '',
  website: '',
  creatorTypes: [],
  creatorTypesOther: '',
  expectedCreators: null,
  monthlyCampaigns: null,
  recruitingMethods: [],
  recruitingMethodsOther: '',
  privacyConsent: false,
  marketingOptIn: false,
};

export type UpdateBrandDraft = <K extends keyof BrandPreRegisterDraft>(
  key: K,
  value: BrandPreRegisterDraft[K],
) => void;
