import { z } from 'zod';

import { normalizedEmailSchema } from '@/shared/lib';

export const CREATOR_PLATFORMS = ['instagram', 'tiktok', 'youtube'] as const;
export const UGC_EXPERIENCES = ['experienced', 'none'] as const;
export const FACE_ON_CAMERA_OPTIONS = ['available', 'unavailable', 'depends'] as const;
export const CREATOR_NAME_MAX = 50;

export type CreatorPlatform = (typeof CREATOR_PLATFORMS)[number];
export type UgcExperience = (typeof UGC_EXPERIENCES)[number];
export type FaceOnCamera = (typeof FACE_ON_CAMERA_OPTIONS)[number];

// 크리에이터 사전 신청. 화면과 서버가 같은 스키마로 검사한다 (오류 message 는 코드).
export const creatorPreRegisterSchema = z.object({
  name: z.string().trim().min(1, 'required').max(CREATOR_NAME_MAX, 'tooLong'),
  email: normalizedEmailSchema,
  platforms: z
    .array(z.enum(CREATOR_PLATFORMS, 'required'))
    .min(1, 'required')
    .transform((values) => [...new Set(values)]),
  ugcExperience: z.enum(UGC_EXPERIENCES, 'required'),
  faceOnCamera: z.enum(FACE_ON_CAMERA_OPTIONS).nullable(),
  privacyConsent: z.literal(true, 'consentRequired'),
  marketingOptIn: z.boolean(),
});

export type CreatorPreRegisterValues = z.output<typeof creatorPreRegisterSchema>;

/** 폼 처음 값. ugcExperience 는 고르기 전이라 null */
export interface CreatorPreRegisterDraft {
  name: string;
  email: string;
  platforms: CreatorPlatform[];
  ugcExperience: UgcExperience | null;
  faceOnCamera: FaceOnCamera | null;
  privacyConsent: boolean;
  marketingOptIn: boolean;
}

export const EMPTY_CREATOR_DRAFT: CreatorPreRegisterDraft = {
  name: '',
  email: '',
  platforms: [],
  ugcExperience: null,
  faceOnCamera: null,
  privacyConsent: false,
  marketingOptIn: false,
};
