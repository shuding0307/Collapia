import { NextResponse } from 'next/server';

import { getAuthUser, IS_PREVIEW_ROLE_ENABLED } from '@/entities/viewer';
import { signAvatarUpload, signOrgLogoUpload } from '@/shared/api/uploads/avatar.server';
import { signChatAttachmentUpload } from '@/shared/api/uploads/chatAttachment.server';
import { signEvidenceUpload } from '@/shared/api/uploads/evidence.server';
import { signFeedbackShotUpload } from '@/shared/api/uploads/feedbackShot.server';
import { signJobAttachmentUpload } from '@/shared/api/uploads/jobAttachment.server';
import { signWarmupProofUpload } from '@/shared/api/uploads/warmupProof.server';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { isUuid } from '@/shared/lib';

// POST /api/uploads/sign — 업로드 토큰 발급 (API 5장). 프로필 사진(avatar)·브랜드 로고(orgLogo)·웜업 인증 사진(warmup)·채팅 첨부(chat)·공고 첨부(jobAttachment)·의견 스크린샷(feedback)·인증 증빙(evidence). 로그인 필요. 사용자당 시간당 20건까지.
export async function POST(request: Request) {
  const user = await getAuthUser();
  const body = (await request.json().catch(() => null)) as {
    kind?: string;
    contentType?: string;
    size?: number;
    collaborationId?: string;
    conversationId?: string;
    orgId?: string;
  } | null;

  const kinds = ['avatar', 'orgLogo', 'warmup', 'chat', 'jobAttachment', 'feedback', 'evidence'];
  if (!body || !kinds.includes(String(body.kind))) {
    return NextResponse.json({ ok: false, reason: 'INVALID_TYPE' }, { status: 400 });
  }
  if (!user) {
    // 로그인 세션이 없는 미리보기 역할은 올리지 않고 화면에서만 미리 본다 (로컬·Preview 전용).
    if (IS_PREVIEW_ROLE_ENABLED) return NextResponse.json({ ok: true, data: { preview: true } });
    return NextResponse.json({ ok: false, reason: 'FORBIDDEN' }, { status: 401 });
  }

  // 사용자당 시간당 20건 (policy/reports-and-sanctions 이용 한도). 토큰을 발급하기 전에 센다.
  const supabase = await createSupabaseServerClient();
  const { error: limitError } = await supabase.rpc('consume_upload_slot');
  if (limitError?.message === 'RATE_LIMITED') {
    return NextResponse.json({ ok: false, reason: 'RATE_LIMITED' }, { status: 429 });
  }

  const file = { contentType: String(body.contentType ?? ''), size: Number(body.size) };
  if (body.kind === 'warmup') {
    const collaborationId = String(body.collaborationId ?? '');
    if (!isUuid(collaborationId)) {
      return NextResponse.json({ ok: false, reason: 'FORBIDDEN' }, { status: 400 });
    }
    const result = await signWarmupProofUpload({ collaborationId, ...file });
    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  }
  if (body.kind === 'chat') {
    const conversationId = String(body.conversationId ?? '');
    if (!isUuid(conversationId)) {
      return NextResponse.json({ ok: false, reason: 'FORBIDDEN' }, { status: 400 });
    }
    const result = await signChatAttachmentUpload({ conversationId, ...file });
    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  }
  if (body.kind === 'jobAttachment') {
    const orgId = String(body.orgId ?? '');
    if (!isUuid(orgId)) {
      return NextResponse.json({ ok: false, reason: 'FORBIDDEN' }, { status: 400 });
    }
    const result = await signJobAttachmentUpload({ orgId, ...file });
    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  }
  if (body.kind === 'evidence') {
    const orgId = String(body.orgId ?? '');
    if (!isUuid(orgId)) {
      return NextResponse.json({ ok: false, reason: 'FORBIDDEN' }, { status: 400 });
    }
    const result = await signEvidenceUpload({ orgId, ...file });
    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  }
  if (body.kind === 'orgLogo') {
    const orgId = String(body.orgId ?? '');
    if (!isUuid(orgId)) {
      return NextResponse.json({ ok: false, reason: 'FORBIDDEN' }, { status: 400 });
    }
    const result = await signOrgLogoUpload(orgId, file);
    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  }
  if (body.kind === 'feedback') {
    const result = await signFeedbackShotUpload(user.id, file);
    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  }
  const result = await signAvatarUpload(user.id, file);
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
