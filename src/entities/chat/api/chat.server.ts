import 'server-only';

import { isUuid } from '@/shared/lib';

import type { ChatViewerContext } from '../model/types';
import { readConversation, readConversations, readMessage } from './readChat';

// 로그인한 계정의 대화 (DB).
export function listConversations(viewer: ChatViewerContext) {
  return readConversations(viewer);
}

export async function getConversation(id: string, viewer: ChatViewerContext) {
  return isUuid(id) ? readConversation(id, viewer) : null;
}

// 실시간으로 받은 새 메시지 하나
export async function getMessage(
  conversationId: string,
  messageId: string,
  viewer: ChatViewerContext,
) {
  if (!isUuid(conversationId) || !isUuid(messageId)) return null;
  return readMessage(conversationId, messageId, viewer);
}
