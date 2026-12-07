import type { BrandLinks, BrandSearchResult } from '../model/brandLinks';

import { MOCK_ORGS } from './mockOrgs';

// 이름을 비교할 때는 공백·대소문자를 무시한다.
function normalize(value: string) {
  return value.replace(/\s+/g, '').toLowerCase();
}

// 목업: 로그인한 매니저(박지훈)의 받은 초대와 보낸 요청. 5단계에서 listMyOrgInvites · listMyConnectionRequests (Supabase) 로 바꾼다.
const MOCK_LINKS: BrandLinks = {
  invites: [
    {
      id: 'binv-1',
      orgId: 'org-nodepad',
      orgName: '노드패드',
      isVerified: true,
      invitedBy: '이은지',
      receivedOn: '2026-12-04',
      expiresOn: '2026-12-18',
    },
  ],
  requests: [
    {
      id: 'breq-1',
      orgId: 'org-tinyfarm',
      orgName: '티니팜',
      isVerified: false,
      requestedOn: '2026-12-04',
      status: 'pending',
      resolvedOn: null,
    },
    {
      id: 'breq-2',
      orgId: 'org-mosaic',
      orgName: '모자이크 스튜디오',
      isVerified: false,
      requestedOn: '2026-11-29',
      status: 'connected',
      resolvedOn: '2026-11-30',
    },
    {
      id: 'breq-3',
      orgId: 'org-snacko',
      orgName: 'Snacko',
      isVerified: false,
      requestedOn: '2026-11-28',
      status: 'declined',
      resolvedOn: '2026-12-01',
    },
  ],
};

export async function getMockBrandLinks(): Promise<BrandLinks> {
  return MOCK_LINKS;
}

// 브랜드 이름으로 검색. 목업: 가짜 브랜드에서 이름에 포함된 것을 찾는다 (5단계에서 searchBrands).
export async function searchMockBrandsByName(
  query: string,
  connectedSlugs: string[],
): Promise<BrandSearchResult[]> {
  const target = normalize(query);
  if (target === '') return [];
  return MOCK_ORGS.filter((org) => normalize(org.name).includes(target))
    .slice(0, 8)
    .map((org) => ({
      id: org.id,
      name: org.name,
      industry: org.industry,
      domain: org.verification.domain,
      isVerified: org.verification.isVerified,
      isConnected: connectedSlugs.includes(org.slug),
    }));
}
