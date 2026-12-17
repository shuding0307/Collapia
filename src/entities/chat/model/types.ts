import type { Database } from '@/shared/types/database';

export type ApplicationStatus = Database['public']['Enums']['application_status'];

// 보는 사람의 쪽: 브랜드(회사·매니저) 또는 크리에이터
export type ChatSide = 'brand' | 'creator';

export type ConversationStatus = 'open' | 'requested';

export interface ChatAttachment {
  name: string;
  size: number;
  type: string;
  /** chat-attachments 저장 경로 (실제 방만) */
  path?: string;
  /** 볼 때 만든 서명 URL (10분). 목업이거나 만들지 못하면 없음 */
  url?: string | null;
}

interface MessageBase {
  id: string;
  /** "YYYY-MM-DDTHH:mm" */
  at: string;
}

// 사람이 쓴 메시지. 브랜드 쪽 메시지에는 보낸 사람 이름이 붙는다.
export interface UserMessage extends MessageBase {
  kind: 'user';
  side: ChatSide;
  senderName: string;
  body: string;
  /** 원문 언어 (번역 보기 버튼을 보일지 정하는 데 쓴다) */
  lang: string;
  attachments: ChatAttachment[];
}

// 지원·상태 변경·제안 같은 시스템 메시지. 공고 이름이 붙고 누르면 그 공고로 간다.
export interface SystemMessage extends MessageBase {
  kind: 'system';
  event: 'applied' | 'status_changed' | 'offered' | 'reapplied';
  jobId: string;
  jobTitle: string;
  /** 상태 변경일 때 */
  from?: ApplicationStatus;
  to?: ApplicationStatus;
  /** 지원·제안·재지원일 때 크리에이터 이름 */
  actorName?: string;
}

export type ChatMessage = UserMessage | SystemMessage;

// 이 상대와 진행 중인 공고 (지원 또는 제안)
export interface JobThread {
  /** 지원 id (제안이면 제안 id) */
  id: string;
  jobId: string;
  jobTitle: string;
  kind: 'application' | 'offer';
  status: ApplicationStatus | 'offered';
}

interface ParticipantBrand {
  id: string;
  slug: string;
  name: string;
  isVerified: boolean;
}

interface ParticipantCreator {
  handle: string;
  name: string;
}

export interface ConversationSummary {
  id: string;
  status: ConversationStatus;
  brand: ParticipantBrand;
  creator: ParticipantCreator;
  /** 마지막 메시지 (보낸 사람 이름 포함). 아직 없으면 null */
  last: {
    text: string;
    senderName: string;
    at: string;
    /** 첨부 개수 (글 없이 파일만 보냈을 때 "파일 n개"로 보인다) */
    fileCount?: number;
  } | null;
  unread: number;
  openJobCount: number;
}

// 채팅에서 보는 사람 (chatViewerFrom)
export interface ChatViewerContext {
  /** 로그인한 사람의 id. uuid 면 DB 를 읽고, 미리보기 역할이면 목업을 쓴다 */
  viewerId: string;
  side: ChatSide;
  /** 크리에이터면 내 프로필 주소 */
  creatorHandle: string | null;
  /** 브랜드 쪽이면 내가 속한 브랜드 slug */
  orgSlugs: string[];
}

export interface ConversationDetail extends ConversationSummary {
  messages: ChatMessage[];
  jobs: JobThread[];
  /** 채팅 요청이면 만료일 ("YYYY-MM-DD"), 요청을 보낸 쪽 */
  request: { expiresOn: string; from: ChatSide } | null;
  blockedBy: ChatSide | null;
}

// 한 메시지 최대 2,000자 (policy/chat 메시지)
export const MESSAGE_MAX = 2000;

// 채팅 첨부: 이미지·PDF (policy/content-and-retention). 영상은 구글 드라이브 링크로 보낸다.
export const CHAT_ATTACHMENT_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
] as const;
export const CHAT_ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;
export const CHAT_ATTACHMENT_MAX_COUNT = 5;

export const CHAT_TABS = ['all', 'unread', 'requests'] as const;
export type ChatTab = (typeof CHAT_TABS)[number];

// 목업에서 "지금". 렌더 중에 현재 시각을 읽으면 Cache Components 가 막아서 고정값을 쓴다.
export const CHAT_MOCK_NOW = '2026-12-05T18:00';
