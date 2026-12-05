import type { CreatorSummary, PortfolioItem } from '../model/types';

// 화면 목업용. 4단계(크리에이터 프로필)에서 Supabase 조회로 바꾸고 지운다.
export async function getMyCreatorSummary(): Promise<CreatorSummary> {
  return {
    name: '김하늘',
    country: 'KR',
    languages: ['ko', 'en'],
    faceVisibility: 'yes',
    rate: { amount: 2000, currency: 'USD' },
  };
}

export async function getMyPortfolioItems(): Promise<PortfolioItem[]> {
  return [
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
  ];
}
