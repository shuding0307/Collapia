export interface OrgManager {
  id: string;
  name: string;
  agencyName: string | null;
  connectedVia: 'invite' | 'request';
}

export interface OrgProfile {
  id: string;
  slug: string;
  name: string;
  logoUrl: string | null;
  coverUrl: string | null;
  /** 인증된 브랜드만 배지가 붙는다. 도메인 메일로 인증했으면 확인된 도메인을 함께 보여준다 (policy/brand-verification). */
  verification: { isVerified: boolean; domain: string | null };
  industry: string;
  /** 업종을 키로 저장한 브랜드(DB)의 키. 목업은 없다. */
  industryKey?: string;
  country: string;
  /** 직접 적은 국가명 (country 가 ZZ 일 때) */
  countryText?: string | null;
  website: string | null;
  description: string;
  stats: {
    totalSelected: number;
    /** 집계할 데이터가 아직 없으면 null */
    avgResponseDays: number | null;
    /** "YYYY-MM" */
    joinedMonth: string;
  };
  managers: OrgManager[];
  /** 매니저가 보낸 연결 요청 중 아직 수락·거절하지 않은 수 (owner·admin 에게만 보여준다) */
  pendingRequestCount: number;
}

export interface OrgReview {
  id: string;
  creatorName: string;
  jobTitle: string;
  rating: 1 | 2 | 3 | 4 | 5;
  body: string;
  /** "YYYY-MM-DD" */
  createdOn: string;
}

export interface OrgReviewSummary {
  count: number;
  /** 후기가 MIN_REVIEWS_FOR_AVERAGE 개 이상일 때만 값이 있다 */
  average: number | null;
  items: OrgReview[];
}

// 평균 별점은 후기 3개 이상부터 보여준다 (초안, policy/feedback-and-reviews).
export const MIN_REVIEWS_FOR_AVERAGE = 3;
