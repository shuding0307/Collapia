// 채팅 첨부 규칙 (버킷 설정이 최종, 여기는 화면과 서버가 같은 값을 쓰기 위한 것). policy/content-and-retention, SECURITY 4장.
export const CHAT_FILE_MAX_BYTES = 10 * 1024 * 1024;
export const CHAT_FILE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
] as const;
export type ChatFileMimeType = (typeof CHAT_FILE_MIME_TYPES)[number];

export const CHAT_FILE_EXTENSIONS: Record<ChatFileMimeType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

export function isChatFileMimeType(value: string): value is ChatFileMimeType {
  return (CHAT_FILE_MIME_TYPES as readonly string[]).includes(value);
}

// 경로: {conversation_id}/{uuid}.{ext} — 첫 폴더가 대화방이라 Storage 정책이 그 방 참여자로 권한을 검사한다.
export function isChatFilePath(path: string, conversationId: string) {
  return (
    path.startsWith(`${conversationId}/`) &&
    /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/.test(path)
  );
}

// 저장된 경로의 확장자로 형식을 안다 (이미지는 정리하면서 webp 로 바뀐다)
export function chatFileTypeOf(path: string): ChatFileMimeType {
  return path.endsWith('.pdf') ? 'application/pdf' : 'image/webp';
}
