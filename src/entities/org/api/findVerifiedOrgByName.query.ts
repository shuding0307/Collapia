import { MOCK_ORGS } from './mockOrgs';

// 이름을 비교할 때는 공백·대소문자를 무시한다 (API 의 name_normalized).
function normalize(name: string) {
  return name.replace(/\s+/g, '').toLowerCase();
}

// 이미 인증된 브랜드와 같은 이름으로는 새 브랜드를 만들 수 없다 (policy/brand-verification). 목업: 가짜 브랜드에서 찾는다.
export async function isVerifiedOrgName(name: string): Promise<boolean> {
  const target = normalize(name);
  return MOCK_ORGS.some((org) => org.verification.isVerified && normalize(org.name) === target);
}
