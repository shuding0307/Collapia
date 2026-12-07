import type { BrandIdentity } from '../model/types';

// 목업 브랜드의 신원정보: 핏플랜만 등록돼 있다 (그 밖의 목업 브랜드는 DB 에 행이 없어 선정할 때 입력 창이 뜬다).
const IDENTITIES: Record<string, BrandIdentity> = {
  fitplan: {
    kind: 'business',
    name: '핏플랜 주식회사',
    representative: '이은지',
    address: '서울특별시 성동구 왕십리로 00, 4층',
    phone: '02-000-0000',
    registrationNumber: '000-00-00000',
  },
};

export function isMockIdentityOrg(orgSlug: string) {
  return orgSlug in IDENTITIES;
}

export function getMockBrandIdentity(orgSlug: string): BrandIdentity | null {
  return IDENTITIES[orgSlug] ?? null;
}
