'use server';

import { getTranslations } from 'next-intl/server';

import {
  AGREEMENT_CHANGE_RETRY_DAYS,
  changeExpiryFrom,
  COLLABORATION_MOCK_DAY,
  diffTerms,
  effectiveChangeStatus,
  listCollaborations,
  repeatBlockedUntil,
  type AgreementChange,
  type AgreementTerms,
  type Collaboration,
  type CollaborationStage,
} from '@/entities/collaboration';
import { getCreatorCollaboration } from '@/entities/collaboration/server';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

import { LIMITS, parseDraft, type ChangeDraft } from '../model/draft';

export type ChangeSide = 'brand' | 'creator';

export interface ProposeContext {
  agreementStatus: Collaboration['agreement']['status'];
  stage: CollaborationStage;
  /** 지금까지의 변경안 기록 (목업 서버는 상태를 기억하지 못해 화면이 넘긴다) */
  changes: AgreementChange[];
  /** 지금 적용 중인 조건서 */
  terms: AgreementTerms;
}

// 로그인한 사람이 이 협업의 어느 쪽인지: 크리에이터 본인이면 creator, 그 브랜드의 회사·매니저면 brand.
async function resolve(collaborationId: string) {
  const [tErrors, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return { error: fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED')) } as const;
  if (viewer.role === 'creator') {
    const handle = viewer.profileHref?.split('/').pop() ?? '';
    const collaboration = await getCreatorCollaboration(collaborationId, { id: viewer.id, handle });
    if (!collaboration) return { error: fail('NOT_FOUND', tErrors('NOT_FOUND')) } as const;
    return { error: null, side: 'creator' as ChangeSide, collaboration, viewer, tErrors } as const;
  }
  if (viewer.role === 'company' || viewer.role === 'manager') {
    const list = await listCollaborations(viewer.orgs.map((org) => org.slug));
    const collaboration = list.find((item) => item.id === collaborationId);
    if (!collaboration) return { error: fail('NOT_FOUND', tErrors('NOT_FOUND')) } as const;
    return { error: null, side: 'brand' as ChangeSide, collaboration, viewer, tErrors } as const;
  }
  return { error: fail('FORBIDDEN', tErrors('FORBIDDEN')) } as const;
}

// 조건 변경 제안 (API 3-11 proposeAgreementChange, policy/collaboration-agreement 흐름 5). 회사·매니저와 크리에이터 어느 쪽이든 낼 수 있고,
// 동의가 끝났고 끝나지 않은 협업에 상대의 응답을 기다리는 변경안이 없을 때만 낼 수 있다. 바꾼 조건과 이유(필수)가 있어야 한다.
// 목업이라 저장·알림은 하지 않는다.
// TODO(6단계): propose_agreement_change RPC (agreement_changes 행, 상대 알림, 조건서 스냅샷).
export async function proposeAgreementChange(
  collaborationId: string,
  draft: ChangeDraft,
  context: ProposeContext,
): Promise<ActionResult<AgreementChange>> {
  const auth = await resolve(collaborationId);
  if (auth.error) return auth.error;
  const t = await getTranslations('agreementChange.errors');

  const hasPending = context.changes.some((item) => effectiveChangeStatus(item) === 'pending');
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
    const blockedUntil = repeatBlockedUntil(context.changes, auth.side, parsed.terms);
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
  const proposerName =
    side === 'creator'
      ? collaboration.creator.name
      : viewer.role === 'manager'
        ? viewer.name
        : collaboration.org.name;
  return ok({
    id: `chg-${collaboration.id}-${context.changes.length + 1}`,
    proposedBy: side,
    proposerName,
    proposedOn: COLLABORATION_MOCK_DAY,
    expiresOn: changeExpiryFrom(COLLABORATION_MOCK_DAY),
    note,
    baseTerms: context.terms,
    terms: parsed.terms,
    status: 'pending',
    respondedOn: null,
  });
}

export interface ChangeContext {
  status: AgreementChange['status'];
  proposedBy: AgreementChange['proposedBy'];
  expiresOn: string;
}

// 변경안에 동의·거절 (API 3-11 respondToAgreementChange). 제안한 쪽의 상대만 할 수 있다. 동의하면 조건서가 바뀌고 버전이 오른다.
// TODO(6단계): respond_to_agreement_change RPC (스냅샷 저장, 양쪽 알림).
export async function respondToAgreementChange(
  collaborationId: string,
  decision: 'accept' | 'decline',
  context: ChangeContext,
): Promise<ActionResult<{ respondedOn: string }>> {
  const auth = await resolve(collaborationId);
  if (auth.error) return auth.error;
  const t = await getTranslations('agreementChange.errors');
  if (effectiveChangeStatus(context) === 'expired') {
    return fail('INVALID_TRANSITION', t('expired'));
  }
  if (context.status !== 'pending') return fail('INVALID_TRANSITION', t('closed'));
  if (context.proposedBy === auth.side) return fail('FORBIDDEN', auth.tErrors('FORBIDDEN'));
  if (decision !== 'accept' && decision !== 'decline') {
    return fail('VALIDATION_FAILED', auth.tErrors('VALIDATION_FAILED'));
  }
  return ok({ respondedOn: COLLABORATION_MOCK_DAY });
}

// 변경안 거두기 (API 3-11 withdrawAgreementChange). 제안한 쪽만, 상대가 응답하기 전에만 할 수 있다.
export async function withdrawAgreementChange(
  collaborationId: string,
  context: ChangeContext,
): Promise<ActionResult<{ respondedOn: string }>> {
  const auth = await resolve(collaborationId);
  if (auth.error) return auth.error;
  const t = await getTranslations('agreementChange.errors');
  if (effectiveChangeStatus(context) === 'expired') {
    return fail('INVALID_TRANSITION', t('expired'));
  }
  if (context.status !== 'pending') return fail('INVALID_TRANSITION', t('closed'));
  if (context.proposedBy !== auth.side) return fail('FORBIDDEN', auth.tErrors('FORBIDDEN'));
  return ok({ respondedOn: COLLABORATION_MOCK_DAY });
}
