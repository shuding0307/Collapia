'use server';

import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { isUuid } from '@/shared/lib';

// 대화방을 열면 읽음으로 (API 3-7 markConversationRead). 사람마다 마지막으로 읽은 시각을 남긴다.
// 실제 방만 mark_conversation_read RPC 를 부른다. 실패해도 화면 흐름은 막지 않는다.
export async function markConversationRead(conversationId: string): Promise<void> {
  if (!isUuid(conversationId)) return;
  const viewer = await getViewer();
  if (!viewer || !isUuid(viewer.id)) return;
  const supabase = await createSupabaseServerClient();
  await supabase.rpc('mark_conversation_read', { p_conversation_id: conversationId });
}
