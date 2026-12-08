import 'server-only';

import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';
import { signFeedbackShotUrls } from '@/shared/api/uploads/feedbackShot.server';

import type { AdminFeedback } from '../model/feedback';

function toSeoulDay(iso: string) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

// A7 의견함: 모든 서비스 의견 (최신순). 내부 메모는 컬럼 권한이 없어 service role 로 읽는다 (SECURITY 3장).
// 부르는 쪽(관리자 화면)이 관리자인지 먼저 확인한다. 스크린샷은 5분짜리 서명 URL 을 붙인다.
export async function readAdminFeedback(): Promise<AdminFeedback[]> {
  const { data } = await createSupabaseAdminClient()
    .from('service_feedback')
    .select(
      'id, category, status, body, page_url, user_agent, screenshot_paths, internal_note, reply, replied_at, created_at, profiles(display_name, account_type)',
    )
    .order('created_at', { ascending: false })
    .limit(500);
  const rows = data ?? [];
  const paths = rows.flatMap((row) => row.screenshot_paths);
  const signed = await signFeedbackShotUrls(paths);
  const urls = new Map(paths.map((path, index) => [path, signed[index] ?? null]));

  return rows.map((row) => {
    const sender = row.profiles as {
      display_name: string | null;
      account_type: string | null;
    } | null;
    const role = sender?.account_type;
    return {
      id: row.id,
      kind: row.category,
      sender: {
        name: sender?.display_name ?? '',
        role: role === 'company' || role === 'manager' ? role : 'creator',
      },
      pageUrl: row.page_url ?? '',
      browser: row.user_agent ?? '',
      createdOn: toSeoulDay(row.created_at),
      status: row.status,
      body: row.body,
      screenshots: row.screenshot_paths.map((path) => path.split('/').pop() ?? path),
      screenshotUrls: row.screenshot_paths.map((path) => urls.get(path) ?? null),
      internalNote: row.internal_note ?? '',
      replies:
        row.reply && row.replied_at
          ? [{ id: `${row.id}-reply`, at: toSeoulDay(row.replied_at), text: row.reply }]
          : [],
    };
  });
}
