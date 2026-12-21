// 공고 첨부 규칙 (버킷 설정이 최종, 여기는 화면과 서버가 같은 값을 쓰기 위한 것). spec/jobs.md 07, SECURITY 4장.
export const JOB_ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;
export const JOB_ATTACHMENT_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
] as const;
export type JobAttachmentMimeType = (typeof JOB_ATTACHMENT_MIME_TYPES)[number];

export const JOB_ATTACHMENT_EXTENSIONS: Record<JobAttachmentMimeType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

export function isJobAttachmentMimeType(value: string): value is JobAttachmentMimeType {
  return (JOB_ATTACHMENT_MIME_TYPES as readonly string[]).includes(value);
}

// 경로: {org_id}/{uuid}.{ext} — 첫 폴더가 브랜드라 Storage 정책이 그 브랜드 멤버로 권한을 검사한다.
export function isJobAttachmentPath(path: string, orgId: string) {
  return (
    path.startsWith(`${orgId}/`) && /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/.test(path)
  );
}

export function isPdfAttachment(path: string) {
  return path.endsWith('.pdf');
}
