import type { Agreement, AgreementChange, AgreementTerms, Collaboration } from '../model/types';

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

export function pendingChange(agreement: Agreement): AgreementChange | null {
  return agreement.changes.find((change) => change.status === 'pending') ?? null;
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
  respondedOn: string,
): Agreement {
  return {
    ...agreement,
    changes: agreement.changes.map((change) =>
      change.id === changeId ? { ...change, status, respondedOn } : change,
    ),
  };
}
