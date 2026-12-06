import type { BrandIdentity } from '../model/types';

// 브랜드가 등록해 둔 신원정보 (사업자 / 개인). 선정하려면 있어야 하고, 크리에이터는 동의하기 전에 이걸 본다.
// 목업: 핏플랜만 등록돼 있다 (그 밖의 브랜드는 선정할 때 입력 창이 뜬다). 5단계에서 brand_identities 조회로 바꾸고 지운다.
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

export async function getBrandIdentity(orgSlug: string): Promise<BrandIdentity | null> {
  return IDENTITIES[orgSlug] ?? null;
}
