'use server';

import { getTranslations } from 'next-intl/server';

import { hasVerifiedOrgWithDomain, isVerifiedOrgName } from '@/entities/org';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { isEvidencePath } from '@/shared/api/uploads/evidence';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

import type { VerifyInput, VerifyOutcome } from '../model/types';
import {
  emailDomain,
  validateCode,
  validateDomainEmail,
  validateVerify,
  websiteHost,
  type Issues,
} from '../model/validate';

// 인증 배지 신청 (API 3-3 requestDomainVerification · confirmDomainCode · submitVerification).
// 실제 브랜드는 submit_verification RPC 로 신청 행을 만들고 브랜드를 "확인 중"으로 바꾼다 (사업자등록증·기타 증빙 → 관리자 검토).
// 증빙 파일은 화면이 먼저 verification 버킷(관리자만 읽음)에 올리고 경로를 넘긴다.
// 도메인 이메일은 인증 코드 메일(Resend, 10단계)이 있어야 해서 실제 계정에는 아직 열지 않는다. 미리보기 역할은 지금처럼 목업.

// 로그인한 실제 계정인지 (미리보기 역할은 목업 흐름)
async function isRealViewer() {
  const viewer = await getViewer();
  return !!viewer && isUuid(viewer.id);
}

async function domainSoon() {
  const [tErrors, t] = await Promise.all([
    getTranslations('errors'),
    getTranslations('verify.errors'),
  ]);
  return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { domainEmail: t('domainSoon') });
}

function errorCodeOf(message: string): ErrorCode {
  return (ERROR_CODES as readonly string[]).includes(message) ? (message as ErrorCode) : 'INTERNAL';
}

// 화면의 방법 → DB verification_method (브랜드 초대는 신청이 아니라 내 브랜드에서 초대를 받는 길이라 빠진다)
const DB_METHODS = { license: 'business_registration', other: 'other_proof' } as const;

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
  if (await isRealViewer()) return domainSoon();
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
  if ((await isRealViewer()) && input.methods.includes('domain')) return domainSoon();
  const issues = validateVerify(input);
  if (Object.keys(issues).length > 0) return failure(issues);

  if (await isRealViewer()) return submitToDatabase(input);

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

// 실제 브랜드의 신청: 증빙 경로를 확인하고 submit_verification RPC 로 저장한다 (멤버 확인·처리 중 신청·이미 인증은 RPC 가 막는다).
async function submitToDatabase(input: VerifyInput): Promise<ActionResult<VerifyOutcome>> {
  const [tErrors, t] = await Promise.all([
    getTranslations('errors'),
    getTranslations('verify.errors'),
  ]);
  if (!input.orgId || !isUuid(input.orgId)) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { brandName: t('notMyBrand') });
  }
  const orgId = input.orgId;
  const methods = input.methods.flatMap((method) =>
    method === 'license' || method === 'other' ? [DB_METHODS[method]] : [],
  );
  if (methods.length === 0) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { methods: t('inviteUseLink') });
  }
  const files = [
    ...(input.methods.includes('license') && input.licenseFile ? [input.licenseFile] : []),
    ...(input.methods.includes('other') ? input.otherFiles : []),
  ];
  if (files.some((file) => !file.path || !isEvidencePath(file.path, orgId))) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { methods: t('uploadAgain') });
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('submit_verification', {
    p_org_id: orgId,
    p_role_title: input.role === 'external' ? 'external_manager' : 'employee',
    p_methods: methods,
    p_evidence_paths: files.map((file) => file.path as string),
    p_note: input.methods.includes('other') ? input.otherNote.trim() : undefined,
  });
  if (error) {
    const code = errorCodeOf(error.message);
    if (code === 'CONFLICT') return fail(code, t('alreadyPending'));
    if (code === 'INVALID_TRANSITION') return fail(code, t('alreadyVerified'));
    if (code === 'NOT_FOUND') {
      return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
        brandName: t('notMyBrand'),
      });
    }
    if (code === 'VALIDATION_FAILED' && error.details === 'evidence') {
      return fail(code, tErrors(code), {
        otherFiles: t('tooManyFiles', { max: 5 }),
      });
    }
    return fail(code, tErrors(code));
  }
  return ok({ status: 'pending', reviewNote: 'manual' });
}
