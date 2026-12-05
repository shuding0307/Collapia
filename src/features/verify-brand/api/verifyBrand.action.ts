'use server';

import { getTranslations } from 'next-intl/server';

import { hasVerifiedOrgWithDomain, isVerifiedOrgName } from '@/entities/org';
import { fail, ok, type ActionResult } from '@/shared/lib';

import type { VerifyInput, VerifyOutcome } from '../model/types';
import {
  emailDomain,
  validateCode,
  validateDomainEmail,
  validateVerify,
  websiteHost,
  type Issues,
} from '../model/validate';

// 인증 배지 신청 (API 3-3 requestDomainVerification · confirmDomainCode · submitVerification). 목업이라 저장·메일 발송은 하지 않는다.
// TODO(3단계~5단계): 인증 코드 메일(Resend)·코드 확인 기록·verification_requests 저장·파일 업로드(4단계)·관리자 알림.

async function failure(issues: Issues) {
  const [tErrors, t] = await Promise.all([
    getTranslations('errors'),
    getTranslations('verify.errors'),
  ]);
  const fieldErrors = Object.fromEntries(
    Object.entries(issues).map(([field, issue]) => [field, t(issue.code, issue.params)]),
  );
  return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), fieldErrors);
}

// 웹사이트와 같은 도메인의 메일로 인증 코드를 보낸다.
export async function requestDomainCode(
  website: string,
  email: string,
): Promise<ActionResult<null>> {
  const issues = validateDomainEmail(website, email);
  if (Object.keys(issues).length > 0) return failure(issues);
  return ok(null);
}

// 코드를 확인한다. 목업은 숫자 6자리면 통과시킨다.
export async function confirmDomainCode(code: string): Promise<ActionResult<null>> {
  const issues = validateCode(code);
  if (Object.keys(issues).length > 0) return failure(issues);
  return ok(null);
}

// 도메인 이메일은 자동 승인 조건 5개를 모두 통과하면 바로 승인, 하나라도 걸리면 관리자 검토 (policy/brand-verification).
// 이메일 인증 코드 확인(1)·웹사이트와 같은 도메인(2)·무료 메일 아님(3)은 입력 검증에서 이미 통과했다.
export async function submitVerification(input: VerifyInput): Promise<ActionResult<VerifyOutcome>> {
  const issues = validateVerify(input);
  if (Object.keys(issues).length > 0) return failure(issues);

  if (input.methods.includes('domain')) {
    const domain = emailDomain(input.domainEmail) ?? websiteHost(input.website) ?? '';
    const [domainTaken, nameTaken] = await Promise.all([
      hasVerifiedOrgWithDomain(domain),
      isVerifiedOrgName(input.brandName),
    ]);
    if (!domainTaken && !nameTaken) return ok({ status: 'approved', domain });
    return ok({ status: 'pending', reviewNote: 'domainCheck' });
  }
  return ok({ status: 'pending', reviewNote: 'manual' });
}
