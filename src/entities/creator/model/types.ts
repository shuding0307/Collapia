import type { CurrencyCode } from '@/shared/lib';
import type { Database } from '@/shared/types/database';

export type FaceVisibility = Database['public']['Enums']['face_visibility'];

// 지원 화면에 자동 첨부되는 프로필 요약 (연락처는 담지 않는다).
export interface CreatorSummary {
  name: string;
  country: string;
  languages: string[];
  faceVisibility: FaceVisibility;
  rate: { amount: number; currency: CurrencyCode } | null;
}

export interface PortfolioItem {
  id: string;
  title: string;
  platform: 'tiktok' | 'instagram' | 'youtube' | null;
  url: string;
}

// 프로필 편집(02)·보기(06-1)에서 쓰는 전체 프로필. 연락처(이메일·전화)는 어디에도 담지 않는다.
export type SocialPlatform = 'tiktok' | 'instagram' | 'youtube';

export interface SocialAccount {
  id: string;
  platform: SocialPlatform;
  url: string;
  /** 크리에이터가 붙이는 이름 (예: "앱 전용 계정", 최대 30자) */
  label: string;
  /** 최대 300자 */
  description: string;
}

export interface Experience {
  id: string;
  companyName: string;
  projectName: string;
  /** "YYYY-MM" */
  startMonth: string;
  endMonth: string | null;
  isCurrent: boolean;
  description: string;
  /** 이 경험에 쓴 SNS 계정 (내 계정 중, 최대 10개) */
  socialAccountIds: string[];
}

export interface CreatorProfile {
  handle: string;
  /** 프로필 주소를 마지막으로 바꾼 시각 (30일에 1번만 바꿀 수 있다) */
  handleChangedAt: string | null;
  displayName: string;
  /** 프로필 사진 주소 (없으면 이름 첫 글자) */
  avatarUrl: string | null;
  headline: string;
  /** 소개 (최대 300자) */
  bio: string;
  country: string;
  languages: string[];
  faceVisibility: FaceVisibility;
  rate: { amount: number; currency: CurrencyCode } | null;
  categories: CreatorCategory[];
  searchIndexable: boolean;
  socialAccounts: SocialAccount[];
  experiences: Experience[];
  portfolio: PortfolioItem[];
}

export const CREATOR_CATEGORIES = [
  'beauty',
  'app',
  'food',
  'fashion',
  'game',
  'education',
  'health',
  'travel',
] as const;
export type CreatorCategory = (typeof CREATOR_CATEGORIES)[number];

export const SOCIAL_PLATFORMS: readonly SocialPlatform[] = ['tiktok', 'instagram', 'youtube'];

// 화면에서 고를 수 있는 국가·언어. 정책에 목록이 없어 임시로 둔 값이다 (worklog 참고).
export const PROFILE_COUNTRY_OPTIONS = [
  'KR',
  'US',
  'JP',
  'CN',
  'GB',
  'CA',
  'AU',
  'SG',
  'VN',
  'TH',
] as const;
export const PROFILE_LANGUAGE_OPTIONS = ['ko', 'en', 'ja', 'zh', 'es', 'vi', 'th'] as const;
