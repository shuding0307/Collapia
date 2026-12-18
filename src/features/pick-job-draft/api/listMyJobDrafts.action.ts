'use server';

import { listStudioJobs } from '@/entities/job/server';
import { getOrganizationBySlug } from '@/entities/org/server';
import { getViewer } from '@/entities/viewer';

export interface JobDraftOption {
  id: string;
  title: string;
  orgName: string;
}

// 프로필 메뉴에서 임시글을 고를 때 읽는다: 내 브랜드들의 임시저장 공고만 (RLS 가 멤버만 허용).
export async function listMyJobDrafts(): Promise<JobDraftOption[]> {
  const viewer = await getViewer();
  if (!viewer || (viewer.role !== 'company' && viewer.role !== 'manager')) return [];
  const orgs = await Promise.all(viewer.orgs.map((item) => getOrganizationBySlug(item.slug)));
  const rows = await listStudioJobs(orgs.flatMap((org) => (org ? [org.id] : [])));
  return rows
    .filter((row) => row.status === 'draft')
    .map((row) => ({ id: row.id, title: row.title, orgName: row.orgName }));
}
