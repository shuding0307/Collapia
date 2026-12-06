import type { BrandIdentity } from '@/entities/collaboration';

export type BrandIdentityInput = BrandIdentity;

export const IDENTITY_LIMITS = {
  name: 80,
  representative: 40,
  address: 200,
  phone: 30,
  registrationNumber: 12,
} as const;

export type IdentityIssue = 'required' | 'tooLong' | 'invalidRegistrationNumber';
export type IdentityIssues = Partial<Record<keyof BrandIdentity, IdentityIssue>>;

const REGISTRATION_PATTERN = /^\d{3}-\d{2}-\d{5}$/;

// 사업자: 상호·대표자·주소·전화번호·사업자등록번호 / 사업자가 아니면(개인 매니저 등): 이름·연락처 (policy/collaboration-agreement 흐름 1)
export function validateIdentity(input: BrandIdentityInput): IdentityIssues {
  const issues: IdentityIssues = {};
  const check = (field: keyof typeof IDENTITY_LIMITS, value: string | null, required: boolean) => {
    const text = (value ?? '').trim();
    if (required && text === '') issues[field] = 'required';
    else if (text.length > IDENTITY_LIMITS[field]) issues[field] = 'tooLong';
  };
  const isBusiness = input.kind === 'business';
  check('name', input.name, true);
  check('phone', input.phone, true);
  check('representative', input.representative, isBusiness);
  check('address', input.address, isBusiness);
  check('registrationNumber', input.registrationNumber, isBusiness);
  if (
    isBusiness &&
    !issues.registrationNumber &&
    !REGISTRATION_PATTERN.test((input.registrationNumber ?? '').trim())
  ) {
    issues.registrationNumber = 'invalidRegistrationNumber';
  }
  return issues;
}
