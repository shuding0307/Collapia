export type ManagerType = 'individual' | 'agency';

export const MANAGER_SPECIALTIES = [
  'beauty',
  'app',
  'food',
  'fashion',
  'game',
  'education',
  'health',
  'travel',
] as const;
export type ManagerSpecialty = (typeof MANAGER_SPECIALTIES)[number];

// 대행 중인 브랜드와의 연결 상태 (spec/brands.md 05-2). 인증 여부는 브랜드 쪽 값이라 여기에 담지 않는다.
export interface ManagerBrandLink {
  slug: string;
  status: 'requested' | 'connected';
}

export interface ManagerJob {
  id: string;
  title: string;
  orgName: string;
  status: 'draft' | 'open';
}

export interface ManagerProfile {
  id: string;
  name: string;
  agencyName: string | null;
  /** 프로필 사진 주소 (없으면 이름 첫 글자) */
  avatarUrl?: string | null;
  type: ManagerType;
  /** 활동 국가 */
  countries: string[];
  languages: string[];
  specialties: ManagerSpecialty[];
  brands: ManagerBrandLink[];
  /** 본인에게만 보이는 내 공고 (임시저장·게시 중) */
  jobs: ManagerJob[];
}
