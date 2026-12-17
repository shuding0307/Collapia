'use client';

import { useEffect, useRef } from 'react';

import type { ChatMessage } from '@/entities/chat';
import { authorizeRealtime, createSupabaseBrowserClient } from '@/shared/api/supabase/browser';
import { isUuid } from '@/shared/lib';

import { getNewMessage } from '../api/getNewMessage.action';

// 대화방의 새 메시지를 실시간으로 받는다 (API 6장 conversation:{id}, messages INSERT). RLS 로 참여자에게만 온다.
// 받은 메시지는 서버에서 화면용으로 다시 읽어 onMessage 로 넘긴다. 목업 방(미리보기 역할)은 구독하지 않는다.
export function useRoomMessages(conversationId: string, onMessage: (message: ChatMessage) => void) {
  const handler = useRef(onMessage);
  useEffect(() => {
    handler.current = onMessage;
  });

  useEffect(() => {
    if (!isUuid(conversationId)) return;
    const supabase = createSupabaseBrowserClient();
    const channel = supabase.channel(`conversation:${conversationId}`).on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload) => {
        const id = (payload.new as { id?: string }).id;
        if (!id) return;
        void getNewMessage(conversationId, id).then((message) => {
          if (message) handler.current(message);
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
  }, [conversationId]);
}
