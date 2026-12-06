// 아직 목업인 화면(4~9단계)을 역할별로 보기 위한 미리보기. 실제 로그인 세션이 없을 때만 쓰고, 화면을 실데이터로 바꾸면 이 파일과 쿠키는 지운다.
// Vercel 운영 배포(VERCEL_ENV=production, main)에서는 꺼지고, 로컬·Preview(dev 브랜치)에서만 켜진다.
export const IS_PREVIEW_ROLE_ENABLED = process.env.VERCEL_ENV !== 'production';

export const PREVIEW_ROLE_COOKIE = 'collapia-preview-role';
export const PREVIEW_ROLES = ['guest', 'creator', 'company', 'manager', 'admin'] as const;
export type PreviewRole = (typeof PREVIEW_ROLES)[number];
