import { MOCK_ORGS } from './mockOrgs';

// 같은 도메인을 쓰는 다른 인증 브랜드가 있는지 (도메인 이메일 자동 승인 조건 4, policy/brand-verification). 목업: 가짜 브랜드에서 찾는다.
export async function hasVerifiedOrgWithDomain(domain: string): Promise<boolean> {
  const target = domain.toLowerCase();
  return MOCK_ORGS.some((org) => org.verification.isVerified && org.verification.domain === target);
}
