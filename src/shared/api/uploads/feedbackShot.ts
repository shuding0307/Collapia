// 의견 스크린샷 규칙 (버킷 설정이 최종). 보낸 사람은 올리기만 하고 다시 읽지 못하며, 운영팀만 본다 (SECURITY 4장).
export const FEEDBACK_SHOT_MAX_BYTES = 5 * 1024 * 1024;
export const FEEDBACK_SHOT_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type FeedbackShotMimeType = (typeof FEEDBACK_SHOT_MIME_TYPES)[number];

export const FEEDBACK_SHOT_EXTENSIONS: Record<FeedbackShotMimeType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export function isFeedbackShotMimeType(value: string): value is FeedbackShotMimeType {
  return (FEEDBACK_SHOT_MIME_TYPES as readonly string[]).includes(value);
}

// 경로: {profile_id}/{uuid}.{ext} — 첫 폴더가 보낸 사람이라 Storage 정책이 본인 폴더에만 올리게 한다.
export function isFeedbackShotPath(path: string, ownerId: string) {
  return (
    path.startsWith(`${ownerId}/`) && /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(path)
  );
}
