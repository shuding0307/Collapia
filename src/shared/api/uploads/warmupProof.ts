// 웜업 인증 사진 규칙 (버킷 설정이 최종, 여기는 화면과 서버가 같은 값을 쓰기 위한 것). policy/collaboration 제출과 확인.
export const WARMUP_PROOF_MAX_BYTES = 5 * 1024 * 1024;
export const WARMUP_PROOF_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type WarmupProofMimeType = (typeof WARMUP_PROOF_MIME_TYPES)[number];

export const WARMUP_PROOF_EXTENSIONS: Record<WarmupProofMimeType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export function isWarmupProofMimeType(value: string): value is WarmupProofMimeType {
  return (WARMUP_PROOF_MIME_TYPES as readonly string[]).includes(value);
}

// 경로: {collaboration_id}/{uuid}.{ext} — 첫 폴더가 협업이라 Storage 정책이 그 협업의 크리에이터·브랜드 멤버로 권한을 검사한다.
export function isWarmupProofPath(path: string, collaborationId: string) {
  return (
    path.startsWith(`${collaborationId}/`) &&
    /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(path)
  );
}
