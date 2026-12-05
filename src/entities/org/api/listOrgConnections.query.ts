import type { OrgConnections } from '../model/connections';

const EMPTY: OrgConnections = { requests: [], invites: [], managers: [] };

// 목업: 브랜드마다 가짜 요청·초대·담당 매니저를 돌려준다. 5단계에서 listOrgMembers · listOrgInvites (Supabase) 로 바꾼다.
const MOCK_CONNECTIONS: Record<string, OrgConnections> = {
  'org-fitplan': {
    requests: [
      {
        id: 'req-1',
        managerId: 'm-2',
        name: 'Mark Lee',
        kind: 'individual',
        agencyName: null,
        requestedOn: '2026-12-04',
        message: '미국 타깃 영어 리뷰 공고를 맡고 싶어요',
      },
    ],
    invites: [
      {
        id: 'inv-1',
        to: 'jiwoo@studio.kr',
        sentOn: '2026-12-02',
        expiresOn: '2026-12-09',
        status: 'pending',
      },
      {
        id: 'inv-2',
        to: 'dana@creative.kr',
        sentOn: '2026-11-20',
        expiresOn: '2026-11-27',
        status: 'expired',
      },
    ],
    managers: [
      {
        id: 'm-1',
        name: '박지훈',
        agencyName: '링크에이전시',
        openJobCount: 1,
        since: '2026-11-30',
      },
    ],
  },
  'org-glowlab': {
    requests: [
      {
        id: 'req-2',
        managerId: 'm-2',
        name: 'Mark Lee',
        kind: 'individual',
        agencyName: null,
        requestedOn: '2026-12-04',
        message: '미국 타깃 영어 리뷰 공고를 맡고 싶어요',
      },
      {
        id: 'req-3',
        managerId: 'm-5',
        name: '최유나',
        kind: 'agency',
        agencyName: '모아에이전시',
        requestedOn: '2026-12-03',
        message: null,
      },
    ],
    invites: [
      {
        id: 'inv-3',
        to: 'jiwoo@studio.kr',
        sentOn: '2026-12-02',
        expiresOn: '2026-12-09',
        status: 'pending',
      },
    ],
    managers: [
      {
        id: 'm-1',
        name: '박지훈',
        agencyName: '링크에이전시',
        openJobCount: 1,
        since: '2026-11-30',
      },
    ],
  },
};

export async function listOrgConnections(orgId: string): Promise<OrgConnections> {
  return MOCK_CONNECTIONS[orgId] ?? EMPTY;
}
