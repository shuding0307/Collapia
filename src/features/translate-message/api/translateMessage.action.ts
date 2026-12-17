'use server';

import { getTranslations } from 'next-intl/server';

import { chatViewerFrom, getMockTranslation } from '@/entities/chat';
import { getConversation } from '@/entities/chat/server';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

// 상대 메시지 "번역 보기" (API 3-7 translateMessage, ADR-0017). 목업이라 준비된 번역문만 돌려준다.
// TODO(6단계): 번역 API 호출, 사용자당 하루 100회·이달 무료 한도, 번역문 캐시.
export async function translateMessage(
  conversationId: string,
  messageId: string,
  targetLang: string,
): Promise<ActionResult<{ text: string; lang: string }>> {
  const [t, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return fail('UNAUTHENTICATED', t('UNAUTHENTICATED'));
  const context = chatViewerFrom(viewer);
  if (!context) return fail('FORBIDDEN', t('FORBIDDEN'));
  if (!(await getConversation(conversationId, context))) return fail('NOT_FOUND', t('NOT_FOUND'));

  const text = await getMockTranslation(conversationId, messageId, targetLang);
  if (!text) return fail('TRANSLATION_UNAVAILABLE', t('TRANSLATION_UNAVAILABLE'));
  return ok({ text, lang: targetLang });
}
