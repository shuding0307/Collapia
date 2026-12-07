import type { CreatorProfile, CreatorSummary, PortfolioItem } from '../model/types';

// 화면 목업용 (미리보기 크리에이터 김하늘). 4단계(크리에이터 프로필)에서 Supabase 조회로 바꾸고 지운다.
const MOCK_PROFILE: CreatorProfile = {
  handle: 'haneul',
  handleChangedAt: null,
  displayName: '김하늘',
  avatarUrl: null,
  headline: '뷰티 · 앱 리뷰 UGC 크리에이터',
  bio: '뷰티와 앱 리뷰 영상을 만들어요. 첫 3초 안에 핵심을 보여 주는 숏폼과, 한 달 동안 이어지는 챌린지 영상을 좋아해요.',
  country: 'KR',
  languages: ['ko', 'en'],
  faceVisibility: 'yes',
  rate: { amount: 2000, currency: 'USD' },
  categories: ['beauty', 'app', 'food'],
  searchIndexable: true,
  socialAccounts: [
    {
      id: 'sns-1',
      platform: 'tiktok',
      url: 'https://www.tiktok.com/@haneul.ugc',
      label: '메인 계정',
      description: '뷰티와 앱 리뷰 영상을 올리는 계정이에요.',
    },
    {
      id: 'sns-2',
      platform: 'tiktok',
      url: 'https://www.tiktok.com/@fitplan_review',
      label: 'FitPlan 앱 전용 계정',
      description: '핏플랜 홈트 챌린지만 올리는 전용 계정이에요.',
    },
  ],
  experiences: [
    {
      id: 'exp-1',
      companyName: '핏플랜',
      projectName: '홈트 앱 30일 챌린지',
      startMonth: '2026-10',
      endMonth: '2026-11',
      isCurrent: false,
      description: '전용 계정을 새로 만들어 30일 동안 하루 한 편씩 올렸어요.',
      socialAccountIds: ['sns-2'],
    },
  ],
  portfolio: [
    {
      id: 'pf-1',
      title: '앱 리뷰 템플릿 A',
      platform: 'tiktok',
      url: 'https://www.tiktok.com/@example/video/1',
    },
    {
      id: 'pf-2',
      title: '캔버스형 반복 영상',
      platform: 'tiktok',
      url: 'https://www.tiktok.com/@example/video/2',
    },
    {
      id: 'pf-3',
      title: '스킨케어 언박싱',
      platform: 'instagram',
      url: 'https://www.instagram.com/reel/example3/',
    },
    {
      id: 'pf-4',
      title: '얼굴 노출 후기',
      platform: 'youtube',
      url: 'https://www.youtube.com/shorts/example4',
    },
  ],
};

export async function getMockCreatorProfile(): Promise<CreatorProfile> {
  return MOCK_PROFILE;
}

export async function getMockCreatorSummary(): Promise<CreatorSummary> {
  return {
    name: MOCK_PROFILE.displayName,
    country: MOCK_PROFILE.country,
    languages: MOCK_PROFILE.languages,
    faceVisibility: MOCK_PROFILE.faceVisibility,
    rate: MOCK_PROFILE.rate,
  };
}

export async function getMockPortfolioItems(): Promise<PortfolioItem[]> {
  return MOCK_PROFILE.portfolio;
}
