'use server';

import { getTranslations } from 'next-intl/server';
import { after } from 'next/server';

import { getCreatorContactState, type CreatorContactState } from '@/entities/creator';
import { getCreatorByHandle, getCreatorIdByHandle } from '@/entities/creator/server';
import { listOrgJobs } from '@/entities/job/server';
import { getOrganizationBySlug } from '@/entities/org/server';
import { dispatchPendingEmails } from '@/entities/notification/server';
import { getViewer } from '@/entities/viewer';
import { getRequestOrigin } from '@/shared/api/supabase/request-origin';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

import { CONTACT_MESSAGE_MAX } from '../model/limits';

// 프로필에서 채팅 요청 보내기·공고 제안하기 (API 3-7 sendChatRequest · 3-6 sendOffer).
// 실제 크리에이터는 send_chat_request / send_offer RPC (인증 브랜드만, 하루 한도·차단·중복 검사, 크리에이터 알림). 목업 크리에이터는 저장하지 않는다.
// 채팅 요청은 크리에이터가 수락해야 방이 열리고, 제안은 방을 열지 않는다 (ADR-0020).
// 새 채팅 요청이면 받은 채팅 요청 메일을 응답 뒤에 바로 보낸다 (동의·설정은 발송 쪽이 확인, 실패하면 예약 호출이 다시 보낸다).

function errorCodeOf(message: string): ErrorCode {
  return (ERROR_CODES as readonly string[]).includes(message) ? (message as ErrorCode) : 'INTERNAL';
}

// 인증된 브랜드의 회사·매니저만 할 수 있다. orgId 를 주면 그 브랜드(내가 속한 인증된 브랜드)로 보낸다.
async function authorize(handle: string, orgId?: string) {
  const [t, viewer, creator] = await Promise.all([
    getTranslations('errors'),
    getViewer(),
    getCreatorByHandle(handle),
  ]);
  if (!viewer) return { error: fail('UNAUTHENTICATED', t('UNAUTHENTICATED')) };
  if (viewer.role !== 'company' && viewer.role !== 'manager') {
    return { error: fail('FORBIDDEN', t('FORBIDDEN')) };
  }
  if (!creator) return { error: fail('NOT_FOUND', t('NOT_FOUND')) };
  const orgs = await Promise.all(viewer.orgs.map((item) => getOrganizationBySlug(item.slug)));
  const verified = orgs.filter((org) => org?.verification.isVerified);
  if (verified.length === 0) return { error: fail('ORG_NOT_VERIFIED', t('ORG_NOT_VERIFIED')) };
  if (orgId !== undefined && !verified.some((org) => org?.id === orgId)) {
    return { error: fail('FORBIDDEN', t('FORBIDDEN')) };
  }
  return {
    error: null,
    verifiedOrgIds: verified.flatMap((org) => (org ? [org.id] : [])),
    // 실제 크리에이터면 id, 목업 크리에이터면 null
    creatorId: await getCreatorIdByHandle(handle),
  };
}

function tooLong(message: string) {
  return message.trim().length > CONTACT_MESSAGE_MAX;
}

export async function sendChatRequest(
  handle: string,
  orgId: string,
  jobId: string | null,
  message: string,
): Promise<ActionResult<{ state: CreatorContactState; conversationId?: string }>> {
  const auth = await authorize(handle, orgId);
  if (auth.error) return auth.error;

  const [t, tErrors] = await Promise.all([
    getTranslations('creatorPublic.chat.errors'),
    getTranslations('errors'),
  ]);
  // 목업 크리에이터는 목업 관계로 미리 거른다. 실제 크리에이터는 RPC 가 방·요청 상태를 DB 값으로 검사한다.
  if (!auth.creatorId && (await getCreatorContactState(handle, orgId)) !== 'none') {
    return fail('CONFLICT', tErrors('CONFLICT'));
  }
  const text = message.trim();
  if (text === '') {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { message: t('required') });
  }
  if (tooLong(text)) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      message: t('tooLong', { max: CONTACT_MESSAGE_MAX }),
    });
  }
  if (!auth.creatorId) return ok({ state: 'requested' });

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc('send_chat_request', {
    p_org_id: orgId,
    p_creator_id: auth.creatorId,
    p_message: text,
    p_job_id: jobId ?? undefined,
  });
  if (error) {
    const code = errorCodeOf(error.message);
    // 이미 대기 중인 요청이 있으면 요청 상태로 보여준다
    if (code === 'CONFLICT') return ok({ state: 'requested' });
    return fail(code, tErrors(code));
  }
  const result = data as { conversationId: string; existing: boolean };
  if (!result.existing) {
    const origin = await getRequestOrigin();
    after(() => dispatchPendingEmails({ origin }));
  }
  // 이미 열린 방이 있으면 새 요청 없이 그 방으로 안내한다
  return ok(
    result.existing
      ? { state: 'room', conversationId: result.conversationId }
      : { state: 'requested' },
  );
}

export async function sendOffer(
  handle: string,
  jobId: string,
  message: string,
): Promise<ActionResult<null>> {
  const auth = await authorize(handle);
  if (auth.error) return auth.error;

  const [t, tErrors] = await Promise.all([
    getTranslations('creatorPublic.offer.errors'),
    getTranslations('errors'),
  ]);
  if (jobId === '') {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { job: t('jobRequired') });
  }
  // 제안은 내가 속한 인증된 브랜드의 공고로만 보낼 수 있다.
  const jobLists = await Promise.all((auth.verifiedOrgIds ?? []).map((id) => listOrgJobs(id)));
  if (!jobLists.flat().some((job) => job.id === jobId)) {
    return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  }
  if (tooLong(message)) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      message: t('tooLong', { max: CONTACT_MESSAGE_MAX }),
    });
  }
  if (!auth.creatorId) return ok(null);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('send_offer', {
    p_job_id: jobId,
    p_creator_id: auth.creatorId,
    p_message: message.trim() || undefined,
  });
  if (error) {
    const code = errorCodeOf(error.message);
    // 이미 지원했거나 같은 공고로 제안한 크리에이터
    if (code === 'CONFLICT') return fail(code, t('duplicate'));
    return fail(code, tErrors(code));
  }
  return ok(null);
}
