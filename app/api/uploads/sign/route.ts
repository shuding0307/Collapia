import { NextResponse } from 'next/server';

import { getAuthUser, IS_PREVIEW_ROLE_ENABLED } from '@/entities/viewer';
import { signAvatarUpload } from '@/shared/api/uploads/avatar.server';

// POST /api/uploads/sign — 업로드 토큰 발급 (API 5장). 지금은 프로필 사진(avatar)만. 로그인 필요.
export async function POST(request: Request) {
  const user = await getAuthUser();
  const body = (await request.json().catch(() => null)) as {
    kind?: string;
    contentType?: string;
    size?: number;
  } | null;

  if (!body || body.kind !== 'avatar') {
    return NextResponse.json({ ok: false, reason: 'INVALID_TYPE' }, { status: 400 });
  }
  if (!user) {
    // 로그인 세션이 없는 미리보기 역할은 올리지 않고 화면에서만 미리 본다 (로컬·Preview 전용).
    if (IS_PREVIEW_ROLE_ENABLED) return NextResponse.json({ ok: true, data: { preview: true } });
    return NextResponse.json({ ok: false, reason: 'FORBIDDEN' }, { status: 401 });
  }

  const result = await signAvatarUpload(user.id, {
    contentType: String(body.contentType ?? ''),
    size: Number(body.size),
  });
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
