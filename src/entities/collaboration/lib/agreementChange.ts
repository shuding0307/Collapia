import {
  AGREEMENT_CHANGE_RESPONSE_DAYS,
  AGREEMENT_CHANGE_RETRY_DAYS,
  COLLABORATION_MOCK_DAY,
  type Agreement,
  type AgreementChange,
  type AgreementTerms,
  type Collaboration,
} from '../model/types';

export function addDays(date: string, days: number) {
  return new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);
}

export function changeExpiryFrom(proposedOn: string) {
  return addDays(proposedOn, AGREEMENT_CHANGE_RESPONSE_DAYS);
}

// 응답 기한이 지났는데 응답이 없는 변경안은 만료로 본다 (6단계에서는 서버가 상태를 expired 로 바꾼다).
export function effectiveChangeStatus(
  change: Pick<AgreementChange, 'status' | 'expiresOn'>,
  today: string = COLLABORATION_MOCK_DAY,
): AgreementChange['status'] {
  return change.status === 'pending' && change.expiresOn < today ? 'expired' : change.status;
}

export function termsEqual(a: AgreementTerms, b: AgreementTerms) {
  return diffTerms(a, b).length === 0 && a.platforms.join() === b.platforms.join();
}

// 같은 쪽이 낸 같은 내용의 변경안이 거절당했고 7일이 안 지났으면 그 날짜(다시 낼 수 있는 첫날)를 돌려준다. 내용이 조금이라도 다르면 새 제안이라 막지 않는다.
export function repeatBlockedUntil(
  changes: AgreementChange[],
  side: AgreementChange['proposedBy'],
  terms: AgreementTerms,
  today: string = COLLABORATION_MOCK_DAY,
): string | null {
  let until: string | null = null;
  for (const change of changes) {
    if (change.status !== 'declined' || change.proposedBy !== side || !change.respondedOn) continue;
    if (!termsEqual(change.terms, terms)) continue;
    const free = addDays(change.respondedOn, AGREEMENT_CHANGE_RETRY_DAYS);
    if (free > today && (until === null || free > until)) until = free;
  }
  return until;
}

// 변경안에서 바꿀 수 있는 조건 (플랫폼·통화·광고 표기는 공고와 표준 조항이라 바꿀 수 없다)
export const CHANGEABLE_TERMS = [
  'pay',
  'videos',
  'length',
  'usage',
  'shipping',
  'additional',
] as const;
export type ChangeableTerm = (typeof CHANGEABLE_TERMS)[number];

// 두 조건서에서 서로 다른 항목
export function diffTerms(before: AgreementTerms, after: AgreementTerms): ChangeableTerm[] {
  const changed: ChangeableTerm[] = [];
  if (before.payType !== after.payType || before.payAmount !== after.payAmount) changed.push('pay');
  if (before.videoCount !== after.videoCount) changed.push('videos');
  if (before.maxLengthSec !== after.maxLengthSec) changed.push('length');
  if (before.usageRights !== after.usageRights) changed.push('usage');
  if (before.productShipping !== after.productShipping) changed.push('shipping');
  if ((before.additional ?? '') !== (after.additional ?? '')) changed.push('additional');
  return changed;
}

// 상대의 응답을 기다리는 변경안 (기한이 지난 것은 만료라 제외)
export function pendingChange(agreement: Agreement): AgreementChange | null {
  return agreement.changes.find((change) => effectiveChangeStatus(change) === 'pending') ?? null;
}

// 동의가 끝났고 아직 끝나지 않은 협업에서, 상대의 응답을 기다리는 변경안이 없을 때만 새 변경안을 낼 수 있다.
export function canProposeChange(collaboration: Pick<Collaboration, 'stage' | 'agreement'>) {
  return (
    collaboration.agreement.status === 'accepted' &&
    collaboration.stage !== 'ended' &&
    pendingChange(collaboration.agreement) === null
  );
}

// 변경안에 동의하면 조건서가 바뀌고 버전이 오른다.
export function applyAcceptedChange(
  agreement: Agreement,
  changeId: string,
  respondedOn: string,
): Agreement {
  const target = agreement.changes.find((change) => change.id === changeId);
  if (!target) return agreement;
  return {
    ...agreement,
    terms: target.terms,
    version: agreement.version + 1,
    changes: agreement.changes.map((change) =>
      change.id === changeId ? { ...change, status: 'accepted', respondedOn } : change,
    ),
  };
}

export function updateChangeStatus(
  agreement: Agreement,
  changeId: string,
  status: AgreementChange['status'],
  respondedOn: string | null,
): Agreement {
  return {
    ...agreement,
    changes: agreement.changes.map((change) =>
      change.id === changeId ? { ...change, status, respondedOn } : change,
    ),
  };
}
