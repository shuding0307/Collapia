import { LEGAL_DOCUMENT_VERSION } from '@/shared/config/legal';

import type { SignupConsents } from './validate';

// 가입 화면에서 받은 동의를 계정 메타데이터에 실어 두었다가 온보딩 완료 때 consent_records 로 저장한다 (API 3-1 completeOnboarding).
// 문서 버전은 약관·개인정보처리방침 초안 버전 (정식 문서가 legal_documents 에 들어가면 그 버전으로 바꾼다).
export const SIGNUP_DOCUMENT_VERSION = LEGAL_DOCUMENT_VERSION;

export interface ConsentPayload {
  age_14: boolean;
  terms: boolean;
  privacy: boolean;
  overseas_transfer: boolean;
  marketing_use: boolean;
  job_info_email: boolean;
}

export function toConsentPayload(consents: SignupConsents): ConsentPayload {
  return {
    age_14: consents.age14,
    terms: consents.terms,
    privacy: consents.privacy,
    overseas_transfer: consents.overseasTransfer,
    marketing_use: consents.marketingUse,
    job_info_email: consents.jobInfoEmail,
  };
}

// 카카오 가입은 OAuth 로 나갔다 돌아오므로, 나가기 전에 받은 동의를 이 쿠키에 잠깐 둔다 (돌아오면 계정 메타데이터로 옮기고 지운다).
export const SIGNUP_CONSENT_COOKIE = 'collapia-signup-consents';
