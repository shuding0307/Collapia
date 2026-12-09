import 'server-only';

import { isUuid } from '@/shared/lib';

import type { BrandLinks, BrandSearchResult } from '../model/brandLinks';
import type { OrgConnections } from '../model/connections';
import type { OrgProfile } from '../model/types';

import { getMockBrandLinks, searchMockBrandsByName } from './brandLinks.query';
import { listMockOrgConnections } from './listOrgConnections.query';
import { MOCK_BRAND_DIRECTORY } from './mockBrandDirectory';
import { MOCK_ORGS } from './mockOrgs';
import { listOrgReviews as listMockOrgReviews } from './listOrgReviews.query';
import { searchBrandCards, withReviewStats } from './readBrandCards';
import { readOrgReviews } from './readOrgReviews';
import { readBrandsByName, readMyBrandLinks, readOrgConnections } from './readConnections';
import { compareBrands, matchesBrandFilters, type BrandSearchPage } from './searchBrands.query';
import { BRANDS_PER_PAGE, type BrandFilters } from '../model/brandDirectory';
import {
  readOrganizationById,
  readOrganizationBySlug,
  readOrganizationMeta,
} from './readOrganization';

// 목업 브랜드면 가짜 데이터, 아니면 DB(organizations)에서 읽는다. 쿠키를 읽으므로 <Suspense> 안에서 부른다.
export async function getOrganizationBySlug(slug: string): Promise<OrgProfile | null> {
  return MOCK_ORGS.find((org) => org.slug === slug) ?? readOrganizationBySlug(slug);
}

export async function getOrganizationById(id: string): Promise<OrgProfile | null> {
  const mock = MOCK_ORGS.find((org) => org.id === id);
  if (mock) return mock;
  return isUuid(id) ? readOrganizationById(id) : null;
}

// 검색엔진용 메타데이터. 쿠키를 읽지 않는다.
export async function getOrganizationMeta(slug: string) {
  const mock = MOCK_ORGS.find((org) => org.slug === slug);
  if (mock) return { name: mock.name, description: mock.description };
  return readOrganizationMeta(slug);
}

// 브랜드 둘러보기: DB 브랜드는 쿼리로 거르고, 목업 브랜드는 같은 필터로 걸러 함께 정렬한다.
// 목업과 섞어 정렬하므로 요청한 페이지 끝까지의 DB 브랜드를 읽는다. 2쪽부터는 개수를 먼저 세서 없는 페이지면 마지막 페이지를 보여준다.
export async function searchBrandDirectory(filters: BrandFilters): Promise<BrandSearchPage> {
  const mocks = MOCK_BRAND_DIRECTORY.filter((brand) => matchesBrandFilters(brand, filters));
  let page = filters.page;
  if (page > 1) {
    const { total } = await searchBrandCards(filters, 0);
    page = Math.min(page, Math.max(1, Math.ceil((total + mocks.length) / BRANDS_PER_PAGE)));
  }
  const real = await searchBrandCards(filters, page * BRANDS_PER_PAGE);
  const total = real.total + mocks.length;
  const start = (page - 1) * BRANDS_PER_PAGE;
  const merged = [...mocks, ...real.brands].sort(compareBrands(filters.sort));
  return {
    items: await withReviewStats(merged.slice(start, start + BRANDS_PER_PAGE)),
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
    searchMockBrandsByName(query, connectedSlugs),
    readBrandsByName(query, connectedSlugs),
  ]);
  return [...real, ...mock].slice(0, 8);
}

// 브랜드 페이지 후기: 실제 브랜드는 공개 후기, 목업 브랜드는 목업 후기
export function listOrgReviews(orgId: string) {
  return isUuid(orgId) ? readOrgReviews(orgId) : listMockOrgReviews(orgId);
}
