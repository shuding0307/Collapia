'use server';

import { getTranslations } from 'next-intl/server';

import { chatViewerFrom } from '@/entities/chat';
import { getConversation } from '@/entities/chat/server';
import { getViewer } from '@/entities/viewer';
import { fail, type ActionResult } from '@/shared/lib';

// 상대 메시지 "번역 보기" (API 3-7 translateMessage, ADR-0017). 번역 연결 전이라 "번역할 수 없음"으로 답한다 (TRANSLATION_ENABLED 로 화면에서도 숨김).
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

  void messageId;
  void targetLang;
  return fail('TRANSLATION_UNAVAILABLE', t('TRANSLATION_UNAVAILABLE'));
}
