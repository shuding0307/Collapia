import { MOCK_ORGS } from './mockOrgs';

// 목업 브랜드의 주소·id 목록 (정적 생성용). 실제 DB 브랜드는 요청 때 렌더링한다.
export function listMockOrgSlugs() {
  return MOCK_ORGS.map((org) => org.slug);
}

export function listMockOrgIds() {
  return MOCK_ORGS.map((org) => org.id);
}
