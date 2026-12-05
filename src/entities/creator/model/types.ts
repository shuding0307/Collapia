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
