import type { AppNotification } from '../model/types';

// TODO(9단계 알림): notifications 테이블 + Realtime 로 바꾼다. 지금은 화면 퍼블리싱용 목업이다 (미리보기 역할의 가짜 사용자 기준).
const BY_VIEWER: Record<string, AppNotification[]> = {
  'c-1': [
    {
      id: 'n-c-1',
      type: 'feedbackReplied',
      createdAt: '2026-12-06T10:20',
      isRead: false,
      link: '/me/feedback',
      params: {},
    },
    {
      id: 'n-c-2',
      type: 'agreementChangeProposed',
      createdAt: '2026-12-05T18:40',
      isRead: false,
      link: '/me/collaborations/collab-h3',
      params: { brand: '핏플랜', job: '앱 리뷰 캔버스 UGC · 영상 30개' },
    },
    {
      id: 'n-c-3',
      type: 'applicationSelected',
      createdAt: '2026-12-05T14:05',
      isRead: false,
      link: '/me/collaborations/collab-h2',
      params: { brand: '글로우랩', job: '선크림 언박싱 후기' },
    },
    {
      id: 'n-c-4',
      type: 'warmupRevisionRequested',
      createdAt: '2026-12-04T11:30',
      isRead: true,
      link: '/me/collaborations/collab-h3',
      params: { brand: '핏플랜' },
    },
    {
      id: 'n-c-5',
      type: 'applicationStatusChanged',
      createdAt: '2026-12-03T09:12',
      isRead: true,
      link: '/me/applications',
      params: { job: '간식 구독 서비스 숏폼' },
    },
    {
      id: 'n-c-6',
      type: 'chatRequestReceived',
      createdAt: '2026-12-02T16:48',
      isRead: true,
      link: '/messages',
      params: { brand: 'Snacko' },
    },
    {
      id: 'n-c-7',
      type: 'jobDeadlineSoon',
      createdAt: '2026-12-01T09:00',
      isRead: true,
      link: '/jobs',
      params: { job: '홈트 앱 30일 챌린지' },
    },
  ],
  'o-1': [
    {
      id: 'n-o-1',
      type: 'applicationReceived',
      createdAt: '2026-12-06T09:30',
      isRead: false,
      link: '/studio/jobs/job-001/applicants',
      params: { job: '앱 리뷰 캔버스 UGC · 영상 30개' },
    },
    {
      id: 'n-o-2',
      type: 'agreementChangeProposed',
      createdAt: '2026-12-05T17:10',
      isRead: false,
      link: '/studio/creators',
      params: { name: 'Emily K.', job: '앱 리뷰 캔버스 UGC · 영상 30개' },
    },
    {
      id: 'n-o-3',
      type: 'verificationApproved',
      createdAt: '2026-12-03T18:45',
      isRead: true,
      link: '/brands/fitplan',
      params: { brand: '핏플랜' },
    },
    {
      id: 'n-o-4',
      type: 'feedbackReplied',
      createdAt: '2026-11-29T12:00',
      isRead: true,
      link: '/me/feedback',
      params: {},
    },
  ],
  'm-1': [
    {
      id: 'n-m-1',
      type: 'orgInviteReceived',
      createdAt: '2026-12-06T08:15',
      isRead: false,
      link: '/me/brands',
      params: { brand: '모자이크 스튜디오' },
    },
    {
      id: 'n-m-2',
      type: 'applicationReceived',
      createdAt: '2026-12-05T13:20',
      isRead: false,
      link: '/studio/jobs/job-002/applicants',
      params: { job: '선크림 언박싱 후기' },
    },
    {
      id: 'n-m-3',
      type: 'offerReceived',
      createdAt: '2026-12-04T10:00',
      isRead: true,
      link: '/messages',
      params: { name: '김하늘' },
    },
    {
      id: 'n-m-4',
      type: 'feedbackReplied',
      createdAt: '2026-12-06T09:00',
      isRead: true,
      link: '/me/feedback',
      params: {},
    },
  ],
};

export async function listNotifications(viewerId: string): Promise<AppNotification[]> {
  return (BY_VIEWER[viewerId] ?? []).map((item) => ({ ...item, params: { ...item.params } }));
}
