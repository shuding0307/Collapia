import type { Database } from '@/shared/types/database';

import type { JobModerationNotice } from '../model/types';
import { getMockJobs } from './mockJobs';
import { toMockJobDetail } from './mockJobDetails';

type JobStatus = Database['public']['Enums']['job_status'];

// 내/브랜드 공고 목록(회사·매니저용)의 한 줄. 게시 중과 임시저장만 있다 (spec/profiles.md 04).
export interface StudioJobRow {
  id: string;
  title: string;
  orgId: string;
  orgName: string;
  managerName: string | null;
  status: Extract<JobStatus, 'open' | 'draft'> | 'closed';
  headcount: number;
  selectedCount: number;
  applicantCount: number;
  /** 마감일 (ISO). 상시모집·임시저장은 null */
  deadline: string | null;
  /** 운영팀이 숨기거나 수정을 요청했으면 그 사유 */
  moderation?: JobModerationNotice | null;
}

// 목업: 임시저장 공고 (아직 이어서 쓰기를 붙이지 않았다). 5단계에서 listMyJobs (Supabase) 로 바꾼다.
const MOCK_DRAFTS: Record<string, { id: string; title: string; orgName: string }[]> = {
  'org-fitplan': [{ id: 'draft-1', title: '러닝 앱 7일 챌린지 (임시저장)', orgName: '핏플랜' }],
  'org-glowlab': [{ id: 'draft-2', title: '겨울 보습 크림 후기 (임시저장)', orgName: '글로우랩' }],
};

// 내가 속한 브랜드들의 공고를 최신순으로 돌려준다 (게시 중 먼저, 임시저장은 뒤).
export async function listMockStudioJobs(orgIds: string[]): Promise<StudioJobRow[]> {
  const open: StudioJobRow[] = getMockJobs()
    .filter((job) => orgIds.includes(job.org.id))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((job) => {
      const detail = toMockJobDetail(job);
      return {
        id: job.id,
        title: job.title,
        orgId: job.org.id,
        orgName: job.org.name,
        managerName: job.managerName,
        status: 'open' as const,
        headcount: job.headcount,
        selectedCount: detail.selectedCount,
        applicantCount: job.applicantCount,
        deadline: detail.deadline,
      };
    });
  const drafts: StudioJobRow[] = orgIds.flatMap((orgId) =>
    (MOCK_DRAFTS[orgId] ?? []).map((draft) => ({
      id: draft.id,
      title: draft.title,
      orgId,
      orgName: draft.orgName,
      managerName: null,
      status: 'draft' as const,
      headcount: 0,
      selectedCount: 0,
      applicantCount: 0,
      deadline: null,
    })),
  );
  return [...open, ...drafts];
}
