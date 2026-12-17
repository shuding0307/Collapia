'use client';

import { useEffect } from 'react';

import { authorizeRealtime, createSupabaseBrowserClient } from '@/shared/api/supabase/browser';
import { useRouter } from '@/shared/i18n';

// 내 대화방 어디에든 새 메시지가 오면 목록(마지막 메시지·안 읽은 수·순서)을 서버에서 다시 그린다.
// RLS 로 내가 참여한 방의 메시지만 온다. 여러 개가 몰려 오면 한 번만 새로 고친다.
const REFRESH_DELAY_MS = 500;

export function ConversationListRefresher({ enabled }: { enabled: boolean }) {
  const router = useRouter();

  useEffect(() => {
    if (!enabled) return;
    const supabase = createSupabaseBrowserClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const channel = supabase
      .channel('conversations:list')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => {
        clearTimeout(timer);
        timer = setTimeout(() => router.refresh(), REFRESH_DELAY_MS);
      });
    let cancelled = false;
    void authorizeRealtime(supabase).then(() => {
      if (!cancelled) channel.subscribe();
    });
    return () => {
      cancelled = true;
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [enabled, router]);

  return null;
}
