// 아직 목업인 화면(4~9단계)을 역할별로 보기 위한 미리보기. 실제 로그인 세션이 없을 때만 쓰고, 화면을 실데이터로 바꾸면 이 파일과 쿠키는 지운다.
// Vercel 운영 배포(VERCEL_ENV=production, main)에서는 꺼지고, 로컬·Preview(dev 브랜치)에서만 켜진다.
export const IS_PREVIEW_ROLE_ENABLED = process.env.VERCEL_ENV !== 'production';

export const PREVIEW_ROLE_COOKIE = 'collapia-preview-role';
export const PREVIEW_ROLES = ['guest', 'creator', 'company', 'manager', 'admin'] as const;
export type PreviewRole = (typeof PREVIEW_ROLES)[number];

// 화면용 가짜 데이터(목업 공고 · 브랜드 · 크리에이터 · 매니저)를 보여줄지. 미리보기 역할과 같은 환경(로컬 · Preview)에서만 켠다.
// 운영(VERCEL_ENV=production)에서는 꺼서 실제 DB 데이터만 보인다. 공고 목록처럼 실제 목록에는 목업을 섞지 않는다 (2026-12-22).
export const MOCK_DATA_ENABLED = IS_PREVIEW_ROLE_ENABLED;
