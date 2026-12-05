import type { ManagerProfile } from '../model/types';

// 화면 목업용 매니저 4명. 브랜드 페이지(`entities/org` 목업)의 담당 매니저와 같은 id 를 쓴다.
// 4·5단계(프로필·브랜드)에서 Supabase 조회로 바꾸고 지운다.
export const MOCK_MANAGERS: ManagerProfile[] = [
  {
    id: 'm-1',
    name: '박지훈',
    agencyName: '링크에이전시',
    type: 'individual',
    countries: ['KR'],
    languages: ['ko', 'en'],
    specialties: ['beauty', 'app'],
    brands: [
      { slug: 'fitplan', status: 'connected' },
      { slug: 'glowlab', status: 'connected' },
      { slug: 'mosaic', status: 'connected' },
      { slug: 'tinyfarm', status: 'requested' },
    ],
    jobs: [
      {
        id: 'draft-001',
        title: '앱 리뷰 캔버스 UGC · 영상 30개',
        orgName: '핏플랜',
        status: 'draft',
      },
      { id: 'job-004', title: '홈트 앱 30일 챌린지', orgName: '핏플랜', status: 'open' },
      { id: 'job-006', title: '비건 스킨케어 3종 사용기', orgName: '글로우랩', status: 'open' },
    ],
  },
  {
    id: 'm-2',
    name: 'Mark Lee',
    agencyName: 'Mark Lee Studio',
    type: 'agency',
    countries: ['KR', 'US'],
    languages: ['ko', 'en'],
    specialties: ['food', 'health'],
    brands: [{ slug: 'snacko', status: 'connected' }],
    jobs: [],
  },
  {
    id: 'm-3',
    name: '이서윤',
    agencyName: null,
    type: 'individual',
    countries: ['KR'],
    languages: ['ko'],
    specialties: ['food', 'travel'],
    brands: [{ slug: 'tinyfarm', status: 'connected' }],
    jobs: [],
  },
  {
    id: 'm-4',
    name: 'Dana Kim',
    agencyName: 'Dana Creative',
    type: 'agency',
    countries: ['US', 'KR'],
    languages: ['en', 'ko'],
    specialties: ['app', 'game'],
    brands: [{ slug: 'mosaic', status: 'connected' }],
    jobs: [],
  },
];
