'use server';

import { getTranslations } from 'next-intl/server';

import {
  AGREEMENT_CHANGE_RETRY_DAYS,
  changeExpiryFrom,
  COLLABORATION_MOCK_DAY,
  diffTerms,
  effectiveChangeStatus,
  repeatBlockedUntil,
  toSeoulDay,
  type AgreementChange,
  type AgreementTerms,
  type Collaboration,
  type CollaborationStage,
} from '@/entities/collaboration';
import { getBrandCollaboration, getCreatorCollaboration } from '@/entities/collaboration/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

import { LIMITS, parseDraft, type ChangeDraft } from '../model/draft';

export type ChangeSide = 'brand' | 'creator';

export interface ProposeContext {
  agreementStatus: Collaboration['agreement']['status'];
  stage: CollaborationStage;
  /** 지금까지의 변경안 기록 (목업 서버는 상태를 기억하지 못해 화면이 넘긴다. 실제 협업은 RPC 가 다시 검사한다) */
  changes: AgreementChange[];
  /** 지금 적용 중인 조건서 */
  terms: AgreementTerms;
}

// 로그인한 사람이 이 협업의 어느 쪽인지: 크리에이터 본인이면 creator, 그 브랜드의 회사·매니저면 brand.
// 실제 협업(uuid)은 협업을 읽지 않고 RPC 가 권한과 쪽을 확인한다. 목업 협업은 목업에서 찾는다.
async function resolve(collaborationId: string) {
  const [tErrors, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return { error: fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED')) } as const;
  const side: ChangeSide | null =
    viewer.role === 'creator'
      ? 'creator'
      : viewer.role === 'company' || viewer.role === 'manager'
        ? 'brand'
        : null;
  if (!side) return { error: fail('FORBIDDEN', tErrors('FORBIDDEN')) } as const;
  if (isUuid(collaborationId)) {
    return {
      error: null,
      side,
      collaboration: null,
      viewer,
      tErrors,
      today: toSeoulDay(),
    } as const;
  }

  const collaboration =
    side === 'creator'
      ? await getCreatorCollaboration(collaborationId, {
          id: viewer.id,
          handle: viewer.profileHref?.split('/').pop() ?? '',
        })
      : await getBrandCollaboration(collaborationId, {
          id: viewer.id,
          orgSlugs: viewer.orgs.map((org) => org.slug),
        });
  if (!collaboration) return { error: fail('NOT_FOUND', tErrors('NOT_FOUND')) } as const;
  return {
    error: null,
    side,
    collaboration,
    viewer,
    tErrors,
    today: COLLABORATION_MOCK_DAY,
  } as const;
}

function errorCodeOf(message: string): ErrorCode {
  return (ERROR_CODES as readonly string[]).includes(message) ? (message as ErrorCode) : 'INTERNAL';
}

// propose_agreement_change 의 VALIDATION_FAILED detail → 입력 칸
type ProposeFieldMessage =
  | 'invalidPay'
  | 'invalidVideos'
  | 'invalidLength'
  | 'additionalTooLong'
  | 'noteRequired'
  | 'nothingChanged';

const PROPOSE_FIELDS: Record<string, { field: string; message: ProposeFieldMessage }> = {
  pay: { field: 'payAmount', message: 'invalidPay' },
  video_count: { field: 'videoCount', message: 'invalidVideos' },
  max_length_sec: { field: 'maxLengthSec', message: 'invalidLength' },
  additional: { field: 'additional', message: 'additionalTooLong' },
  note: { field: 'note', message: 'noteRequired' },
  terms: { field: 'form', message: 'nothingChanged' },
};

// 조건 변경 제안 (API 3-11 proposeAgreementChange, policy/collaboration-agreement 흐름 5). 회사·매니저와 크리에이터 어느 쪽이든 낼 수 있고,
// 동의가 끝났고 끝나지 않은 협업에 상대의 응답을 기다리는 변경안이 없을 때만 낼 수 있다. 바꾼 조건과 이유(필수)가 있어야 한다.
// 실제 협업은 propose_agreement_change RPC (변경안 행, 상대 알림, 응답 기한 3일). 목업 협업은 저장하지 않는다.
export async function proposeAgreementChange(
  collaborationId: string,
  draft: ChangeDraft,
  context: ProposeContext,
): Promise<ActionResult<AgreementChange>> {
  const auth = await resolve(collaborationId);
  if (auth.error) return auth.error;
  const t = await getTranslations('agreementChange.errors');
  const { today } = auth;

  const hasPending = context.changes.some(
    (item) => effectiveChangeStatus(item, today) === 'pending',
  );
  if (context.agreementStatus !== 'accepted' || context.stage === 'ended' || hasPending) {
    return fail('INVALID_TRANSITION', t('unavailable'));
  }
  const parsed = parseDraft(draft, context.terms);
  if (!parsed.ok) {
    return fail(
      'VALIDATION_FAILED',
      auth.tErrors('VALIDATION_FAILED'),
      Object.fromEntries(
        Object.entries(parsed.errors).map(([field, code]) => [
          field,
          t(code, { max: LIMITS.additional }),
        ]),
      ),
    );
  }
  const note = draft.note.trim();
  const fieldErrors: Record<string, string> = {};
  if (note === '') fieldErrors.note = t('noteRequired');
  else if (note.length > LIMITS.note) fieldErrors.note = t('noteTooLong', { max: LIMITS.note });
  if (diffTerms(context.terms, parsed.terms).length === 0) fieldErrors.form = t('nothingChanged');
  else {
    // 거절당한 같은 내용은 7일 동안 다시 제안할 수 없다. 내용이 조금이라도 다르면 새 제안이다.
    const blockedUntil = repeatBlockedUntil(context.changes, auth.side, parsed.terms, today);
    if (blockedUntil) {
      fieldErrors.form = t('repeatBlocked', {
        days: AGREEMENT_CHANGE_RETRY_DAYS,
        date: blockedUntil.replaceAll('-', '.'),
      });
    }
  }
  if (Object.keys(fieldErrors).length > 0) {
    return fail('VALIDATION_FAILED', auth.tErrors('VALIDATION_FAILED'), fieldErrors);
  }

  const { collaboration, viewer, side } = auth;
  let id = `chg-${collaborationId}-${context.changes.length + 1}`;
  if (!collaboration) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc('propose_agreement_change', {
      p_collaboration_id: collaborationId,
      p_pay_type: parsed.terms.payType,
      p_pay_amount: parsed.terms.payAmount,
      // 변경안은 숫자로만 받는다 (검증을 통과한 값)
      p_video_count: parsed.terms.videoCount ?? 0,
      p_max_length_sec: parsed.terms.maxLengthSec,
      p_usage_rights: parsed.terms.usageRights,
      p_product_shipping: parsed.terms.productShipping,
      p_additional: parsed.terms.additional ?? '',
      p_note: note,
    });
    if (error) {
      const code = errorCodeOf(error.message);
      const field = code === 'VALIDATION_FAILED' ? PROPOSE_FIELDS[error.details] : undefined;
      if (field) {
        return fail(code, auth.tErrors(code), {
          [field.field]: t(field.message, { max: LIMITS.additional }),
        });
      }
      if (code === 'INVALID_TRANSITION' || (code === 'CONFLICT' && error.details === 'pending')) {
        return fail(code, t('unavailable'));
      }
      return fail(code, auth.tErrors(code));
    }
    id = data;
  }

  const proposerName =
    side === 'creator'
      ? (collaboration?.creator.name ?? viewer.name)
      : viewer.role === 'manager' || !collaboration
        ? viewer.name
        : collaboration.org.name;
  return ok({
    id,
    proposedBy: side,
    proposerName,
    proposedOn: today,
    expiresOn: changeExpiryFrom(today),
    note,
    baseTerms: context.terms,
    terms: parsed.terms,
    status: 'pending',
    respondedOn: null,
  });
}

export interface ChangeContext {
  id: string;
  status: AgreementChange['status'];
  proposedBy: AgreementChange['proposedBy'];
  expiresOn: string;
}

// 변경안 상태를 화면이 넘긴 값으로 먼저 검사한다. 실제 협업은 RPC 가 DB 값으로 다시 검사한다.
function checkPending(
  context: ChangeContext,
  today: string,
  t: Awaited<ReturnType<typeof getTranslations<'agreementChange.errors'>>>,
) {
  if (effectiveChangeStatus(context, today) === 'expired') {
    return fail('INVALID_TRANSITION', t('expired'));
  }
  if (context.status !== 'pending') return fail('INVALID_TRANSITION', t('closed'));
  return null;
}

// 변경안 RPC 를 부르고 오류를 화면 문구로 바꾼다
async function callChangeRpc(
  call: (
    supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  ) => PromiseLike<{ error: { message: string } | null }>,
  t: Awaited<ReturnType<typeof getTranslations<'agreementChange.errors'>>>,
  tErrors: Awaited<ReturnType<typeof getTranslations<'errors'>>>,
) {
  const { error } = await call(await createSupabaseServerClient());
  if (!error) return null;
  const code = errorCodeOf(error.message);
  return fail(code, code === 'INVALID_TRANSITION' ? t('closed') : tErrors(code));
}

// 변경안에 동의·거절 (API 3-11 respondToAgreementChange). 제안한 쪽의 상대만 할 수 있다. 동의하면 조건서가 바뀌고 버전이 오른다.
// 실제 협업은 respond_agreement_change RPC (버전 올림, 제안한 쪽 알림).
export async function respondToAgreementChange(
  collaborationId: string,
  decision: 'accept' | 'decline',
  context: ChangeContext,
): Promise<ActionResult<{ respondedOn: string }>> {
  const auth = await resolve(collaborationId);
  if (auth.error) return auth.error;
  const t = await getTranslations('agreementChange.errors');
  const invalid = checkPending(context, auth.today, t);
  if (invalid) return invalid;
  if (context.proposedBy === auth.side) return fail('FORBIDDEN', auth.tErrors('FORBIDDEN'));
  if (decision !== 'accept' && decision !== 'decline') {
    return fail('VALIDATION_FAILED', auth.tErrors('VALIDATION_FAILED'));
  }
  if (!auth.collaboration) {
    const failed = await callChangeRpc(
      (supabase) =>
        supabase.rpc('respond_agreement_change', {
          p_agreement_id: context.id,
          p_accept: decision === 'accept',
        }),
      t,
      auth.tErrors,
    );
    if (failed) return failed;
  }
  return ok({ respondedOn: auth.today });
}

// 변경안 거두기 (API 3-11 withdrawAgreementChange). 제안한 쪽만, 상대가 응답하기 전에만 할 수 있다.
export async function withdrawAgreementChange(
  collaborationId: string,
  context: ChangeContext,
): Promise<ActionResult<{ respondedOn: string }>> {
  const auth = await resolve(collaborationId);
  if (auth.error) return auth.error;
  const t = await getTranslations('agreementChange.errors');
  const invalid = checkPending(context, auth.today, t);
  if (invalid) return invalid;
  if (context.proposedBy !== auth.side) return fail('FORBIDDEN', auth.tErrors('FORBIDDEN'));
  if (!auth.collaboration) {
    const failed = await callChangeRpc(
      (supabase) => supabase.rpc('withdraw_agreement_change', { p_agreement_id: context.id }),
      t,
      auth.tErrors,
    );
    if (failed) return failed;
  }
  return ok({ respondedOn: auth.today });
}
