import {
  AGREEMENT_ADDITIONAL_MAX,
  AGREEMENT_NOTE_MAX,
  type AgreementTerms,
} from '@/entities/collaboration';
import { toMajorUnits, toMinorUnits } from '@/shared/lib';

export const USAGE_RIGHTS: AgreementTerms['usageRights'][] = [
  'organic',
  'ads_30d',
  'ads_90d',
  'ads_180d',
  'ads_365d',
  'unlimited',
];

// 영상 수·길이는 공고와 같은 범위 (policy/jobs-and-applications, jobs 테이블 check)
export const LIMITS = {
  videoCountMax: 50,
  maxLengthMin: 1,
  maxLengthMax: 90,
  note: AGREEMENT_NOTE_MAX,
  additional: AGREEMENT_ADDITIONAL_MAX,
} as const;

// 변경안 입력 (문자열로 들고 있다가 서버 액션이 숫자로 바꿔 검증한다)
export interface ChangeDraft {
  payType: AgreementTerms['payType'];
  payAmount: string;
  videoCount: string;
  maxLengthSec: string;
  usageRights: AgreementTerms['usageRights'];
  productShipping: boolean;
  additional: string;
  note: string;
}

export function draftFromTerms(terms: AgreementTerms): ChangeDraft {
  return {
    payType: terms.payType,
    payAmount: String(toMajorUnits(terms.payAmount, terms.currency)),
    videoCount: terms.videoCount === null ? '' : String(terms.videoCount),
    maxLengthSec: String(terms.maxLengthSec),
    usageRights: terms.usageRights,
    productShipping: terms.productShipping,
    additional: terms.additional ?? '',
    note: '',
  };
}

export type ParsedTerms =
  | { ok: true; terms: AgreementTerms }
  | {
      ok: false;
      errors: Record<
        string,
        'invalidPay' | 'invalidVideos' | 'invalidLength' | 'additionalTooLong'
      >;
    };

// 입력을 현재 조건서 위에 얹어 변경안 조건서를 만든다. 플랫폼·통화는 공고 값이라 그대로 둔다.
export function parseDraft(draft: ChangeDraft, current: AgreementTerms): ParsedTerms {
  const errors: Record<
    string,
    'invalidPay' | 'invalidVideos' | 'invalidLength' | 'additionalTooLong'
  > = {};
  const payMajor = Number(draft.payAmount);
  if (!Number.isFinite(payMajor) || payMajor <= 0) errors.payAmount = 'invalidPay';
  const videoCount = Number(draft.videoCount);
  if (!Number.isInteger(videoCount) || videoCount < 1 || videoCount > LIMITS.videoCountMax) {
    errors.videoCount = 'invalidVideos';
  }
  const maxLengthSec = Number(draft.maxLengthSec);
  if (
    !Number.isInteger(maxLengthSec) ||
    maxLengthSec < LIMITS.maxLengthMin ||
    maxLengthSec > LIMITS.maxLengthMax
  ) {
    errors.maxLengthSec = 'invalidLength';
  }
  const additional = draft.additional.trim();
  if (additional.length > LIMITS.additional) errors.additional = 'additionalTooLong';
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    terms: {
      ...current,
      payType: draft.payType,
      payAmount: toMinorUnits(payMajor, current.currency),
      videoCount,
      maxLengthSec,
      usageRights: draft.usageRights,
      productShipping: draft.productShipping,
      additional: additional === '' ? null : additional,
    },
  };
}
