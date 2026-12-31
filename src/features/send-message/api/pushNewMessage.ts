import 'server-only';

import { getTranslations } from 'next-intl/server';

import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';
import { isPushConfigured, sendWebPush } from '@/shared/api/push/webPush.server';

// 새 메시지 웹 푸시 (ADR-0012). 받는 쪽(그 방의 상대편)에게만, 그 방을 10분 안에 읽은 사람은 건너뛰고 방마다 1시간에 한 번만 보낸다.
// 규칙은 DB 함수 claim_message_push 가 한 번에 처리한다. 메시지 내용은 담지 않는다 (잠금 화면에 보이므로 "새 메시지가 있어요"만).
// 푸시가 실패해도 메시지 보내기에는 영향이 없어야 해서 오류를 던지지 않는다. 푸시 설정이 없으면 아무것도 하지 않는다.
export async function pushNewMessage(input: {
  conversationId: string;
  senderId: string;
  senderName: string;
}) {
  if (!isPushConfigured()) return;
  try {
    const admin = createSupabaseAdminClient();
    const { data: conversation } = await admin
      .from('conversations')
      .select('org_id, creator_id, status')
      .eq('id', input.conversationId)
      .maybeSingle();
    if (!conversation || conversation.status !== 'active') return;

    // 받는 사람: 보낸 사람이 크리에이터면 브랜드 멤버 전체, 브랜드 쪽이면 크리에이터
    const { data: members } = await admin
      .from('org_members')
      .select('profile_id')
      .eq('org_id', conversation.org_id)
      .eq('status', 'active');
    const memberIds = (members ?? []).map((row) => row.profile_id);
    const recipients = (
      memberIds.includes(input.senderId) ? [conversation.creator_id] : memberIds
    ).filter((id) => id !== input.senderId);
    if (recipients.length === 0) return;

    const { data: claimed } = await admin.rpc('claim_message_push', {
      p_conversation_id: input.conversationId,
      p_recipient_ids: recipients,
    });
    if (!claimed || claimed.length === 0) return;

    const [{ data: subscriptions }, { data: profiles }] = await Promise.all([
      admin.from('push_subscriptions').select('id, user_id, endpoint, keys').in('user_id', claimed),
      admin.from('profiles').select('id, locale').in('id', claimed),
    ]);
    if (!subscriptions || subscriptions.length === 0) return;

    const localeOf = new Map<string, 'ko' | 'en'>(
      (profiles ?? []).map((row) => [row.id, row.locale === 'en' ? 'en' : 'ko']),
    );
    const gone: string[] = [];
    await Promise.all(
      subscriptions.map(async (subscription) => {
        const locale = localeOf.get(subscription.user_id) ?? 'ko';
        const t = await getTranslations({ locale, namespace: 'webPush' });
        const keys = subscription.keys as { p256dh?: string; auth?: string };
        if (!keys.p256dh || !keys.auth) return;
        const result = await sendWebPush(
          { endpoint: subscription.endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } },
          {
            title: input.senderName,
            body: t('newMessage'),
            // 한국어는 접두사 없이, 영어는 /en
            url: `${locale === 'en' ? '/en' : ''}/messages/${input.conversationId}`,
            tag: `conversation-${input.conversationId}`,
          },
        );
        if (result === 'gone') gone.push(subscription.id);
      }),
    );
    if (gone.length > 0) await admin.from('push_subscriptions').delete().in('id', gone);
  } catch {
    // 푸시는 덤이라 실패해도 조용히 넘어간다
  }
}
