import { publicEnv } from '@/shared/config/env';

// 프로필 사진 규칙 (버킷 설정이 최종, 여기는 화면과 서버가 같은 값을 쓰기 위한 것). SECURITY 4장.
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
export const AVATAR_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type AvatarMimeType = (typeof AVATAR_MIME_TYPES)[number];

export const AVATAR_EXTENSIONS: Record<AvatarMimeType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export function isAvatarMimeType(value: string): value is AvatarMimeType {
  return (AVATAR_MIME_TYPES as readonly string[]).includes(value);
}

// 경로: {profile_id}/{uuid}.{ext} — 첫 폴더가 주인이라 Storage 정책이 이 폴더로 권한을 검사한다.
export function isOwnAvatarPath(path: string, ownerId: string) {
  return (
    path.startsWith(`${ownerId}/`) && /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(path)
  );
}

// avatars 는 공개 버킷이라 주소만 있으면 누구나 본다. 경로를 DB 에 두고 주소는 볼 때 만든다.
export function getAvatarUrl(path: string | null | undefined) {
  return path
    ? `${publicEnv.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${path}`
    : null;
}

// 브랜드 로고 경로: orgs/{org_id}/{uuid}.{ext} (avatars 버킷). Storage 정책이 그 브랜드의 owner · admin 만 쓰게 한다.
export function isOrgLogoPath(path: string, orgId: string) {
  return (
    path.startsWith(`orgs/${orgId}/`) &&
    /^orgs\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(path)
  );
}

// 경로에서 브랜드 id 를 꺼낸다 (브랜드 로고 경로가 아니면 null)
export function orgIdOfLogoPath(path: string) {
  const match = /^orgs\/([0-9a-f-]{36})\/[0-9a-f-]{36}\.(jpg|png|webp)$/.exec(path);
  return match ? match[1] : null;
}
