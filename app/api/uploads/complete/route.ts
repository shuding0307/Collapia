import { NextResponse } from 'next/server';

import { getAuthUser } from '@/entities/viewer';
import { completeAvatarUpload } from '@/shared/api/uploads/avatar.server';
import { completeChatAttachmentUpload } from '@/shared/api/uploads/chatAttachment.server';
import { completeEvidenceUpload } from '@/shared/api/uploads/evidence.server';
import { completeFeedbackShotUpload } from '@/shared/api/uploads/feedbackShot.server';
import { completeWarmupProofUpload } from '@/shared/api/uploads/warmupProof.server';

// POST /api/uploads/complete — 올라간 파일 검증·정리 (API 4장). 본인 경로(웜업은 본인 협업, 채팅은 참여한 방 경로)만. 로그인 필요.
export async function POST(request: Request) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ ok: false, reason: 'FORBIDDEN' }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { kind?: string; path?: string } | null;
  if (
    !body ||
    !['avatar', 'warmup', 'chat', 'feedback', 'evidence'].includes(String(body.kind)) ||
    typeof body.path !== 'string'
  ) {
    return NextResponse.json({ ok: false, reason: 'INVALID_IMAGE' }, { status: 400 });
  }

  const result =
    body.kind === 'warmup'
      ? await completeWarmupProofUpload(user.id, body.path)
      : body.kind === 'chat'
        ? await completeChatAttachmentUpload(body.path)
        : body.kind === 'feedback'
          ? await completeFeedbackShotUpload(user.id, body.path)
          : body.kind === 'evidence'
            ? await completeEvidenceUpload(user.id, body.path)
            : await completeAvatarUpload(user.id, body.path);
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
