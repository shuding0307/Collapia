import 'server-only';

import { isUuid } from '@/shared/lib';

import type { OrgProfile } from '../model/types';

import { MOCK_ORGS } from './mockOrgs';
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
