import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';

import type { MyFeedback } from '../model/types';

function toSeoulDay(iso: string) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

// 내가 보낸 서비스 의견 (최신순). RLS 로 본인 의견만, 컬럼 권한으로 운영팀 내부 메모는 읽지 않는다.
export async function readMyFeedback(viewerId: string): Promise<MyFeedback[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('service_feedback')
    .select('id, category, status, body, screenshot_paths, reply, replied_at, created_at')
    .eq('user_id', viewerId)
    .order('created_at', { ascending: false });
  return (data ?? []).map((row) => ({
    id: row.id,
    kind: row.category,
    status: row.status,
    createdOn: toSeoulDay(row.created_at),
    body: row.body,
    screenshotCount: row.screenshot_paths.length,
    // 답변은 의견 하나에 하나 (다시 쓰면 바뀐다)
    replies:
      row.reply && row.replied_at
        ? [{ id: `${row.id}-reply`, at: toSeoulDay(row.replied_at), text: row.reply }]
        : [],
  }));
}
