import { MOCK_ORGS } from './mockOrgs';
import type { OrgProfile } from '../model/types';

export function listMockOrgSlugs() {
  return MOCK_ORGS.map((org) => org.slug);
}

// 목업: 가짜 데이터에서 찾는다. 5단계에서 getOrganization(slug) (Supabase) 로 바꾼다.
export async function getOrganizationBySlug(slug: string): Promise<OrgProfile | null> {
  return MOCK_ORGS.find((org) => org.slug === slug) ?? null;
}
