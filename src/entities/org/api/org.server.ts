import 'server-only';

import { MOCK_DATA_ENABLED } from '@/shared/config/preview-role';
import { isUuid } from '@/shared/lib';

import type { BrandLinks, BrandSearchResult } from '../model/brandLinks';
import type { OrgConnections } from '../model/connections';
import type { OrgProfile } from '../model/types';

import { getMockBrandLinks, searchMockBrandsByName } from './brandLinks.query';
import { listMockOrgConnections } from './listOrgConnections.query';
import { MOCK_ORGS } from './mockOrgs';
import { listOrgReviews as listMockOrgReviews } from './listOrgReviews.query';
import { searchBrandCards, withReviewStats } from './readBrandCards';
export { readCanManageOrg, readIsCreatorOfOwnerlessOrg } from './readCanEditOrg';
export { readMyJoinRequests } from './readMyJoinRequests';
import { readOrgReviews } from './readOrgReviews';
import { readBrandsByName, readMyBrandLinks, readOrgConnections } from './readConnections';
import type { BrandSearchPage } from './searchBrands.query';
import { BRANDS_PER_PAGE, type BrandFilters } from '../model/brandDirectory';
import {
  readOrganizationById,
  readOrganizationBySlug,
  readOrganizationMeta,
} from './readOrganization';

// 목업 브랜드는 미리보기 환경(MOCK_DATA_ENABLED)에서만 있다.
function mockOrgs(): OrgProfile[] {
  return MOCK_DATA_ENABLED ? MOCK_ORGS : [];
}

// 목업 브랜드(미리보기 환경만)면 가짜 데이터, 아니면 DB(organizations)에서 읽는다. 쿠키를 읽으므로 <Suspense> 안에서 부른다.
export async function getOrganizationBySlug(slug: string): Promise<OrgProfile | null> {
  return mockOrgs().find((org) => org.slug === slug) ?? readOrganizationBySlug(slug);
}

export async function getOrganizationById(id: string): Promise<OrgProfile | null> {
  const mock = mockOrgs().find((org) => org.id === id);
  if (mock) return mock;
  return isUuid(id) ? readOrganizationById(id) : null;
}

// 검색엔진용 메타데이터. 쿠키를 읽지 않는다.
export async function getOrganizationMeta(slug: string) {
  const mock = mockOrgs().find((org) => org.slug === slug);
  if (mock) return { name: mock.name, description: mock.description };
  return readOrganizationMeta(slug);
}

// 브랜드 둘러보기: DB 브랜드를 쿼리로 거르고 정렬해 한 페이지씩 보여 준다.
// 2쪽부터는 개수를 먼저 세서 없는 페이지면 마지막 페이지를 보여준다.
export async function searchBrandDirectory(filters: BrandFilters): Promise<BrandSearchPage> {
  let page = filters.page;
  if (page > 1) {
    const { total } = await searchBrandCards(filters, 0);
    page = Math.min(page, Math.max(1, Math.ceil(total / BRANDS_PER_PAGE)));
  }
  const { brands, total } = await searchBrandCards(filters, page * BRANDS_PER_PAGE);
  const start = (page - 1) * BRANDS_PER_PAGE;
  return {
    items: await withReviewStats(brands.slice(start, start + BRANDS_PER_PAGE)),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / BRANDS_PER_PAGE)),
  };
}

// 내가 받은 브랜드 초대·보낸 연결 요청 (매니저). 미리보기 역할(가짜 id)은 목업, 실제 계정은 DB.
export async function getMyBrandLinks(viewerId: string): Promise<BrandLinks> {
  return isUuid(viewerId) ? readMyBrandLinks(viewerId) : getMockBrandLinks();
}

// 한 브랜드의 연결 요청·초대·담당 매니저 (owner·admin 화면).
export async function listOrgConnections(orgId: string): Promise<OrgConnections> {
  return isUuid(orgId) ? readOrgConnections(orgId) : listMockOrgConnections(orgId);
}

// 연결 요청할 브랜드 찾기: 목업 브랜드와 DB 브랜드를 같이 찾는다.
export async function searchBrandsByName(
  query: string,
  connectedSlugs: string[],
): Promise<BrandSearchResult[]> {
  const [mock, real] = await Promise.all([
    MOCK_DATA_ENABLED ? searchMockBrandsByName(query, connectedSlugs) : [],
    readBrandsByName(query, connectedSlugs),
  ]);
  return [...real, ...mock].slice(0, 8);
}

// 브랜드 페이지 후기: 실제 브랜드는 공개 후기, 목업 브랜드는 목업 후기
export function listOrgReviews(orgId: string) {
  return isUuid(orgId) ? readOrgReviews(orgId) : listMockOrgReviews(orgId);
}
