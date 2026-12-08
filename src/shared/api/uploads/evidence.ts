// 인증 증빙 규칙 (버킷 설정이 최종). 신청한 브랜드 멤버는 올리기만 하고 다시 읽지 못하며, 관리자만 본다 (SECURITY 4장).
export const EVIDENCE_MAX_BYTES = 10 * 1024 * 1024;
export const EVIDENCE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
] as const;
export type EvidenceMimeType = (typeof EVIDENCE_MIME_TYPES)[number];

export const EVIDENCE_EXTENSIONS: Record<EvidenceMimeType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

export function isEvidenceMimeType(value: string): value is EvidenceMimeType {
  return (EVIDENCE_MIME_TYPES as readonly string[]).includes(value);
}

// 경로: {org_id}/{uuid}.{ext} — 첫 폴더가 브랜드라 Storage 정책이 그 브랜드 멤버에게만 올리게 한다.
export function isEvidencePath(path: string, orgId: string) {
  return (
    path.startsWith(`${orgId}/`) && /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/.test(path)
  );
}
