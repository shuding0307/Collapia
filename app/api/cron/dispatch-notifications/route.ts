import { NextResponse } from 'next/server';

import { dispatchPendingEmails } from '@/entities/notification/server';
import { serverEnv } from '@/shared/config/server-env';

// GET /api/cron/dispatch-notifications — 메일 발송 대기열을 한 번 처리한다. 서버 액션 뒤에도 바로 보내지만, 실패해서 기다리는 줄을 다시 보내는 안전망이다.
// Vercel Cron 이 `Authorization: Bearer $CRON_SECRET` 으로 부른다 (vercel.json 의 crons). CRON_SECRET 이 없으면 항상 거절한다.
export async function GET(request: Request) {
  const secret = serverEnv.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const summary = await dispatchPendingEmails({ origin: new URL(request.url).origin });
  return NextResponse.json({ ok: true, ...summary });
}
