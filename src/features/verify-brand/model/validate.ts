import { z } from 'zod';

import {
  ALLOWED_FILE_TYPES,
  FREE_MAIL_DOMAINS,
  VERIFY_LIMITS,
  VERIFY_METHODS,
  VERIFY_ROLES,
  type FileMeta,
  type VerifyInput,
} from './types';

export interface Issue {
  code:
    | 'required'
    | 'fileRequired'
    | 'tooLong'
    | 'invalidUrl'
    | 'invalidEmail'
    | 'domainMismatch'
    | 'freeMail'
    | 'codeNotConfirmed'
    | 'invalidCode'
    | 'fileType'
    | 'fileTooLarge'
    | 'tooManyFiles';
  params?: Record<string, number>;
}
export type Issues = Record<string, Issue>;

/** https 주소의 호스트 (www. 는 뗀다). 주소가 아니면 null */
export function websiteHost(website: string): string | null {
  try {
    const url = new URL(website.trim());
    return url.protocol === 'https:' ? url.hostname.replace(/^www\./, '').toLowerCase() : null;
  } catch {
    return null;
  }
}

export function emailDomain(email: string): string | null {
  if (!z.email().safeParse(email.trim()).success) return null;
  return email.trim().split('@')[1]?.toLowerCase() ?? null;
}

export function isFreeMailDomain(domain: string) {
  return (FREE_MAIL_DOMAINS as readonly string[]).includes(domain);
}

function checkFile(file: FileMeta): Issue | null {
  if (!(ALLOWED_FILE_TYPES as readonly string[]).includes(file.type)) return { code: 'fileType' };
  if (file.size > VERIFY_LIMITS.fileBytes) {
    return { code: 'fileTooLarge', params: { mb: VERIFY_LIMITS.fileBytes / 1024 / 1024 } };
  }
  return null;
}

// 도메인 이메일: 웹사이트와 같은 도메인이고 무료 메일이 아니어야 코드를 보낸다.
export function validateDomainEmail(website: string, email: string): Issues {
  const issues: Issues = {};
  const host = websiteHost(website);
  if (!host) issues.website = { code: 'invalidUrl' };
  const domain = emailDomain(email);
  if (email.trim() === '') issues.domainEmail = { code: 'required' };
  else if (!domain) issues.domainEmail = { code: 'invalidEmail' };
  else if (isFreeMailDomain(domain)) issues.domainEmail = { code: 'freeMail' };
  else if (host && domain !== host) issues.domainEmail = { code: 'domainMismatch' };
  return issues;
}

export function validateVerify(input: VerifyInput): Issues {
  const issues: Issues = {};
  const brandName = input.brandName.trim();
  if (brandName === '') issues.brandName = { code: 'required' };
  else if (brandName.length > VERIFY_LIMITS.brandName) {
    issues.brandName = { code: 'tooLong', params: { max: VERIFY_LIMITS.brandName } };
  }
  const website = input.website.trim();
  if (website === '') issues.website = { code: 'required' };
  else if (!websiteHost(website)) issues.website = { code: 'invalidUrl' };
  if (!(VERIFY_ROLES as readonly string[]).includes(input.role)) issues.role = { code: 'required' };

  const methods = input.methods.filter((method) =>
    (VERIFY_METHODS as readonly string[]).includes(method),
  );
  if (methods.length === 0) issues.methods = { code: 'required' };

  if (methods.includes('domain')) {
    Object.assign(issues, validateDomainEmail(input.website, input.domainEmail));
    if (!issues.domainEmail && !input.domainCodeConfirmed) {
      issues.domainEmail = { code: 'codeNotConfirmed' };
    }
  }
  if (methods.includes('license')) {
    if (!input.licenseFile) issues.licenseFile = { code: 'fileRequired' };
    else {
      const problem = checkFile(input.licenseFile);
      if (problem) issues.licenseFile = problem;
    }
  }
  if (methods.includes('other')) {
    const note = input.otherNote.trim();
    if (note === '') issues.otherNote = { code: 'required' };
    else if (note.length > VERIFY_LIMITS.otherNote) {
      issues.otherNote = { code: 'tooLong', params: { max: VERIFY_LIMITS.otherNote } };
    }
    if (input.otherFiles.length > VERIFY_LIMITS.otherFilesMax) {
      issues.otherFiles = { code: 'tooManyFiles', params: { max: VERIFY_LIMITS.otherFilesMax } };
    } else {
      const problem = input.otherFiles.map(checkFile).find((item) => item !== null);
      if (problem) issues.otherFiles = problem;
    }
  }
  return issues;
}

export function validateCode(code: string): Issues {
  return /^\d{6}$/.test(code.trim()) ? {} : { code: { code: 'invalidCode' } };
}
