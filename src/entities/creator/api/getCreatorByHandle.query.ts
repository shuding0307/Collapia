import { MOCK_DATA_ENABLED } from '@/shared/config/preview-role';
import {
  MIN_REVIEWS_FOR_CREATOR_AVERAGE,
  type CreatorContactState,
  type CreatorReview,
  type CreatorReviewSummary,
} from '../model/review';
import type { CreatorProfile, SocialPlatform } from '../model/types';

import { MOCK_CREATOR_CARDS } from './mockCreatorCards';
import { getMockCreatorProfile } from './mockCreator';

const PLATFORM_URL: Record<SocialPlatform, (handle: string) => string> = {
  tiktok: (handle) => `https://www.tiktok.com/@${handle}`,
  instagram: (handle) => `https://www.instagram.com/${handle}/`,
  youtube: (handle) => `https://www.youtube.com/@${handle}`,
};

// 김수아는 와이어프레임 06-1 처럼 전체 정보를 채우고, 나머지는 카드 정보에서 만든 간단한 프로필이다.
const SUAH_EXTRAS: Pick<
  CreatorProfile,
  'bio' | 'rate' | 'socialAccounts' | 'experiences' | 'portfolio'
> = {
  bio: '앱 리뷰와 뷰티 숏폼을 만들어요. 앱 전용 계정을 만들어 챌린지 영상을 꾸준히 올려 본 경험이 있어요.',
  rate: { amount: 2000, currency: 'USD' },
  socialAccounts: [
    {
      id: 'sns-s1',
      platform: 'tiktok',
      url: 'https://www.tiktok.com/@suah.ugc',
      label: '메인 계정',
      description: '앱 리뷰와 뷰티 숏폼',
    },
    {
      id: 'sns-s2',
      platform: 'tiktok',
      url: 'https://www.tiktok.com/@fitplan_review',
      label: '앱 전용 계정',
      description: '핏플랜 홈트 챌린지 전용',
    },
    {
      id: 'sns-s3',
      platform: 'instagram',
      url: 'https://www.instagram.com/suah.daily/',
      label: '',
      description: '',
    },
  ],
  experiences: [
    {
      id: 'exp-s1',
      companyName: '핏플랜',
      projectName: '홈 앱 30일 챌린지',
      startMonth: '2026-11',
      endMonth: '2026-12',
      isCurrent: false,
      description: '앱 전용 TikTok 계정을 만들어 템플릿대로 영상 30개를 올렸어요.',
      socialAccountIds: ['sns-s2'],
    },
    {
      id: 'exp-s2',
      companyName: '뷰티 브랜드 A',
      projectName: '선크림 리뷰',
      startMonth: '2026-06',
      endMonth: '2026-08',
      isCurrent: false,
      description: '제품 리뷰 숏폼 12개를 만들었고 광고 소재로 쓰였어요.',
      socialAccountIds: [],
    },
  ],
  portfolio: [
    {
      id: 'pf-s1',
      title: '홈 앱 3일 후기',
      platform: 'tiktok',
      url: 'https://www.tiktok.com/@suah.ugc/video/1',
    },
    {
      id: 'pf-s2',
      title: '선크림 비교',
      platform: 'instagram',
      url: 'https://www.instagram.com/reel/suah2/',
    },
    {
      id: 'pf-s3',
      title: '가계부 앱 사용기',
      platform: 'youtube',
      url: 'https://www.youtube.com/shorts/suah3',
    },
    {
      id: 'pf-s4',
      title: '언박싱 테스트',
      platform: 'tiktok',
      url: 'https://www.tiktok.com/@suah.ugc/video/4',
    },
  ],
};

function fromCard(handle: string): CreatorProfile | null {
  const card = MOCK_CREATOR_CARDS.find((item) => item.id === handle);
  if (!card) return null;
  const extras = handle === 'suah' ? SUAH_EXTRAS : null;
  return {
    handle: card.id,
    handleChangedAt: null,
    displayName: card.displayName,
    avatarUrl: null,
    headline: card.headline,
    bio: extras?.bio ?? '',
    country: card.country,
    languages: card.languages,
    faceVisibility: card.faceVisibility,
    rate: extras?.rate ?? null,
    categories: card.categories,
    searchIndexable: true,
    socialAccounts:
      extras?.socialAccounts ??
      card.platforms.map((platform, index) => ({
        id: `sns-${card.id}-${index}`,
        platform,
        url: PLATFORM_URL[platform](card.id.replace(/-/g, '.')),
        label: index === 0 ? '메인 계정' : '',
        description: '',
      })),
    experiences: extras?.experiences ?? [],
    portfolio: extras?.portfolio ?? [],
  };
}

export function listMockCreatorHandles() {
  return ['haneul', ...MOCK_CREATOR_CARDS.map((card) => card.id)];
}

// 목업 크리에이터(가짜 데이터)에서 찾는다. 실제 DB 조회는 server.ts 의 getCreatorByHandle 이 목업에 없을 때 이어서 한다.
export async function getMockCreatorByHandle(handle: string): Promise<CreatorProfile | null> {
  if (!MOCK_DATA_ENABLED) return null;
  if (handle === 'haneul') return getMockCreatorProfile();
  return fromCard(handle);
}

const MOCK_REVIEWS: Record<string, CreatorReview[]> = {
  suah: [
    {
      id: 'rv-1',
      brandName: '핏플랜',
      jobTitle: '홈 앱 30일 챌린지',
      rating: 5,
      body: '약속한 일정대로 꾸준히 올려 줬고 소통이 빨랐어요.',
      createdOn: '2026-12-02',
    },
    {
      id: 'rv-2',
      brandName: '뷰티 브랜드 A',
      jobTitle: '선크림 리뷰',
      rating: 4,
      body: '제품 설명이 정확하고 영상 퀄리티가 좋았어요.',
      createdOn: '2026-08-30',
    },
    {
      id: 'rv-3',
      brandName: '글로우랩',
      jobTitle: '세럼 언박싱',
      rating: 5,
      body: '촬영본 수정 요청에도 빠르게 대응해 줬어요.',
      createdOn: '2026-07-18',
    },
  ],
  haneul: [
    {
      id: 'rv-4',
      brandName: '핏플랜',
      jobTitle: '홈트 앱 30일 챌린지',
      rating: 5,
      body: '전용 계정 운영이 꼼꼼했어요.',
      createdOn: '2026-11-28',
    },
  ],
};

export async function listCreatorReviews(handle: string): Promise<CreatorReviewSummary> {
  const items = MOCK_REVIEWS[handle] ?? [];
  const average =
    items.length >= MIN_REVIEWS_FOR_CREATOR_AVERAGE
      ? Math.round((items.reduce((sum, item) => sum + item.rating, 0) / items.length) * 10) / 10
      : null;
  return { count: items.length, average, items };
}

// 목업: 브랜드와 이 크리에이터의 채팅 관계 ("크리에이터 handle:브랜드 id"). 채팅방은 브랜드 ↔ 크리에이터 단위다 (ADR-0015).
// 5단계에서 conversations · chat_requests 조회로 바꾼다.
const MOCK_CONTACT: Record<string, CreatorContactState> = {
  'doyun:org-fitplan': 'room',
  'emily-k:org-fitplan': 'requested',
  'suah:org-glowlab': 'room',
};

export async function getCreatorContactState(
  handle: string,
  orgId: string,
): Promise<CreatorContactState> {
  return MOCK_CONTACT[`${handle}:${orgId}`] ?? 'none';
}
