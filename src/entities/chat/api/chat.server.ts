import 'server-only';

import { isUuid } from '@/shared/lib';

import type { ChatViewerContext } from '../model/types';
import { getConversation as getMockConversation, listConversations as listMock } from './mockChat';
import { readConversation, readConversations } from './readChat';

// 로그인한 실제 계정(uuid)은 DB 를, 미리보기 역할은 목업을 읽는다.
export function listConversations(viewer: ChatViewerContext) {
  return isUuid(viewer.viewerId) ? readConversations(viewer) : listMock(viewer);
}

export async function getConversation(id: string, viewer: ChatViewerContext) {
  if (!isUuid(viewer.viewerId)) return getMockConversation(id, viewer);
  return isUuid(id) ? readConversation(id, viewer) : null;
}
