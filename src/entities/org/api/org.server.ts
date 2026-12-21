import 'server-only';

import { isUuid } from '@/shared/lib';

import type { BrandLinks, BrandSearchResult } from '../model/brandLinks';
import type { OrgConnections } from '../model/connections';
import type { OrgProfile } from '../model/types';

import { searchBrandCards, withReviewStats } from './readBrandCards';
export { readCanManageOrg, readIsCreatorOfOwnerlessOrg } from './readCanEditOrg';
export { readMyJoinRequests } from './readMyJoinRequests';
import { readOrgReviews } from './readOrgReviews';
import { readBrandsByName, readMyBrandLinks, readOrgConnections } from './readConnections';
import { BRANDS_PER_PAGE, type BrandFilters, type BrandSearchPage } from '../model/brandDirectory';
import {
  readOrganizationById,
  readOrganizationBySlug,
  readOrganizationMeta,
} from './readOrganization';

// DB(organizations)에서 읽는다. 쿠키를 읽으므로 <Suspense> 안에서 부른다.
export async function getOrganizationBySlug(slug: string): Promise<OrgProfile | null> {
  return readOrganizationBySlug(slug);
}

export async function getOrganizationById(id: string): Promise<OrgProfile | null> {
  return isUuid(id) ? readOrganizationById(id) : null;
}

// 검색엔진용 메타데이터. 쿠키를 읽지 않는다.
export async function getOrganizationMeta(slug: string) {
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

// 내가 받은 브랜드 초대·보낸 연결 요청 (매니저).
export async function getMyBrandLinks(viewerId: string): Promise<BrandLinks> {
  return readMyBrandLinks(viewerId);
}

// 한 브랜드의 연결 요청·초대·담당 매니저 (owner·admin 화면).
export async function listOrgConnections(orgId: string): Promise<OrgConnections> {
  return readOrgConnections(orgId);
}

// 연결 요청할 브랜드 찾기
export async function searchBrandsByName(
  query: string,
  connectedSlugs: string[],
): Promise<BrandSearchResult[]> {
  return (await readBrandsByName(query, connectedSlugs)).slice(0, 8);
}

// 브랜드 페이지 후기 (공개 후기)
export function listOrgReviews(orgId: string) {
  return isUuid(orgId)
    ? readOrgReviews(orgId)
    : Promise.resolve({ count: 0, average: null, items: [] });
}
