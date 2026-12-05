// 퍼블리싱 단계 미리보기용. 로그인(3단계)을 붙이면 이 파일과 쿠키는 지운다.
export const PREVIEW_ROLE_COOKIE = 'collapia-preview-role';
export const PREVIEW_ROLES = ['guest', 'creator', 'company', 'manager', 'admin'] as const;
export type PreviewRole = (typeof PREVIEW_ROLES)[number];
