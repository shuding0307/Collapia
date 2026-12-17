'use server';

import { chatViewerFrom, type ChatMessage } from '@/entities/chat';
import { getMessage } from '@/entities/chat/server';
import { getViewer } from '@/entities/viewer';

// 실시간으로 알게 된 새 메시지를 화면용으로 읽는다 (보낸 사람 이름·공고 이름 포함). RLS 로 참여자에게만 읽힌다.
export async function getNewMessage(
  conversationId: string,
  messageId: string,
): Promise<ChatMessage | null> {
  const viewer = await getViewer();
  const context = viewer ? chatViewerFrom(viewer) : null;
  if (!context) return null;
  return getMessage(conversationId, messageId, context);
}
