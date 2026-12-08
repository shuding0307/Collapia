export const VERIFY_ROLES = ['employee', 'external'] as const;
export type VerifyRole = (typeof VERIFY_ROLES)[number];

export const VERIFY_METHODS = ['domain', 'license', 'invite', 'other'] as const;
export type VerifyMethod = (typeof VERIFY_METHODS)[number];

// 고른 증빙 파일. 화면에서는 파일을 들고 있다가 제출할 때 verification 버킷에 올리고, 서버 액션에는 이름·크기·형식·경로만 넘긴다.
export interface FileMeta {
  name: string;
  size: number;
  type: string;
  /** 올리기 전의 파일 (화면 안에서만) */
  file?: File;
  /** 올린 뒤의 verification 버킷 경로 (실제 브랜드만) */
  path?: string;
}

// 신청할 수 있는 내 브랜드 (회사·매니저가 연결된 브랜드). 브랜드 이름으로 찾는다.
export interface VerifyBrandOption {
  id: string;
  name: string;
}

export interface VerifyInput {
  /** 화면이 브랜드 이름으로 찾은 내 브랜드 id (실제 브랜드만. 서버가 멤버인지 다시 확인한다) */
  orgId: string | null;
  brandName: string;
  website: string;
  role: string;
  methods: string[];
  domainEmail: string;
  /** 인증 코드를 확인했는지. 목업이라 클라이언트가 알려 주고, 3단계에서는 서버가 코드 확인 기록으로 판단한다. */
  domainCodeConfirmed: boolean;
  licenseFile: FileMeta | null;
  otherNote: string;
  otherFiles: FileMeta[];
}

export type VerifyOutcome =
  | { status: 'approved'; domain: string }
  | { status: 'pending'; reviewNote: 'manual' | 'domainCheck' };

export const VERIFY_LIMITS = {
  brandName: 80,
  otherNote: 500,
  fileBytes: 10 * 1024 * 1024,
  otherFilesMax: 5,
} as const;

export const ALLOWED_FILE_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
] as const;

// 무료 메일 도메인은 회사 도메인으로 인정하지 않는다 (자동 승인 조건 3). 초안 목록, 운영하면서 보탠다.
export const FREE_MAIL_DOMAINS = [
  'gmail.com',
  'naver.com',
  'daum.net',
  'hanmail.net',
  'kakao.com',
  'nate.com',
  'outlook.com',
  'hotmail.com',
  'yahoo.com',
  'icloud.com',
] as const;
