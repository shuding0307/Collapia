import type { Database } from '@/shared/types/database';

type Enums = Database['public']['Enums'];

export type JobType = Enums['job_type'];
export type JobPlatform = Enums['platform'];
export type FaceRequirement = Enums['face_requirement'];
export type PayType = Enums['pay_type'];
export type CurrencyCode = Enums['currency_code'];

export const JOB_TYPES: readonly JobType[] = ['canvas_ugc', 'single_ugc', 'review_unboxing'];
export const JOB_PLATFORMS: readonly JobPlatform[] = ['tiktok', 'instagram', 'youtube'];
export const FACE_REQUIREMENTS: readonly FaceRequirement[] = ['required', 'any', 'not_allowed'];
export const PAY_TYPES: readonly PayType[] = ['per_video', 'fixed'];

// 목록 카드에 필요한 값만 담은 공고 요약 (09 상세는 별도 모델).
export interface JobSummary {
  id: string;
  title: string;
  org: { id: string; name: string; logoUrl: string | null; isVerified: boolean };
  managerName: string | null;
  jobType: JobType;
  platforms: JobPlatform[];
  otherPlatforms: string[];
  faceRequirement: FaceRequirement;
  languages: string[];
  countries: string[];
  payType: PayType;
  /** 통화별 최소 단위 (USD·EUR = cent, KRW = 원) */
  payAmount: number;
  currency: CurrencyCode;
  /** 정렬·필터용 달러 환산값 (cent) */
  payUsdEquiv: number;
  headcount: number;
  applicantCount: number;
  videoLengthSec: number;
  isRolling: boolean;
  /** 마감까지 남은 날 (오늘 마감 = 0). 상시모집은 null */
  daysLeft: number | null;
  productShipping: boolean;
  sampleRequired: boolean;
  createdAt: string;
}
