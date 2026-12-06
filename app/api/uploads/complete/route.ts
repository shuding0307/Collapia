import { NextResponse } from 'next/server';

import { getAuthUser } from '@/entities/viewer';
import { completeAvatarUpload } from '@/shared/api/uploads/avatar.server';

// POST /api/uploads/complete — 올라간 파일 검증·정리 (API 4장). 본인 경로만. 로그인 필요.
export async function POST(request: Request) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ ok: false, reason: 'FORBIDDEN' }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { kind?: string; path?: string } | null;
  if (!body || body.kind !== 'avatar' || typeof body.path !== 'string') {
    return NextResponse.json({ ok: false, reason: 'INVALID_IMAGE' }, { status: 400 });
  }

  const result = await completeAvatarUpload(user.id, body.path);
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
