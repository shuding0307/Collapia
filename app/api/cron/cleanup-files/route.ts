import { NextResponse } from 'next/server';

import { cleanupFiles } from '@/shared/api/uploads/cleanup.server';
import { serverEnv } from '@/shared/config/server-env';

// GET /api/cron/cleanup-files — 보관 기간이 지난 파일을 지운다 (웜업 인증 사진, 인증 증빙, 연결 안 된 업로드). 하루 한 번.
// Vercel Cron 이 `Authorization: Bearer $CRON_SECRET` 으로 부른다 (vercel.json 의 crons). CRON_SECRET 이 없으면 항상 거절한다.
export async function GET(request: Request) {
  const secret = serverEnv.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const summary = await cleanupFiles();
  return NextResponse.json({ ok: true, ...summary });
}
