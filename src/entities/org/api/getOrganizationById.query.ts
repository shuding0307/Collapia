import type { OrgProfile } from '../model/types';

import { MOCK_ORGS } from './mockOrgs';

export function listMockOrgIds() {
  return MOCK_ORGS.map((org) => org.id);
}

// 목업: 가짜 데이터에서 찾는다. 5단계에서 getOrganization(id) (Supabase) 로 바꾼다.
export async function getOrganizationById(id: string): Promise<OrgProfile | null> {
  return MOCK_ORGS.find((org) => org.id === id) ?? null;
}
