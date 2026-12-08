'use client';

import { useEffect, useRef } from 'react';

import type { AppNotification } from '@/entities/notification';
import { authorizeRealtime, createSupabaseBrowserClient } from '@/shared/api/supabase/browser';
import { isUuid } from '@/shared/lib';

import { getNewNotification } from '../api/getNewNotification.action';

// 내 새 알림을 실시간으로 받는다 (API 6장 user:{id}, notifications INSERT). RLS 로 본인 알림만 온다.
// 받은 알림은 서버에서 화면용으로 다시 읽어 onNotification 으로 넘긴다. 미리보기 역할은 구독하지 않는다.
export function useNewNotifications(
  viewerId: string,
  onNotification: (notification: AppNotification) => void,
) {
  const handler = useRef(onNotification);
  useEffect(() => {
    handler.current = onNotification;
  });

  useEffect(() => {
    if (!isUuid(viewerId)) return;
    const supabase = createSupabaseBrowserClient();
    const channel = supabase.channel(`user:${viewerId}`).on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${viewerId}`,
      },
      (payload) => {
        const id = (payload.new as { id?: string }).id;
        if (!id) return;
        void getNewNotification(id).then((notification) => {
          if (notification) handler.current(notification);
        });
      },
    );
    let cancelled = false;
    void authorizeRealtime(supabase).then(() => {
      if (!cancelled) channel.subscribe();
    });
    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [viewerId]);
}
