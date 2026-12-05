// 브랜드가 크리에이터에게 남긴 후기 (06-1 "브랜드 후기", 프로필 전체를 볼 수 있는 사람에게만 보인다)
export interface CreatorReview {
  id: string;
  brandName: string;
  jobTitle: string;
  rating: 1 | 2 | 3 | 4 | 5;
  body: string;
  /** "YYYY-MM-DD" */
  createdOn: string;
}

export interface CreatorReviewSummary {
  count: number;
  /** 후기가 MIN_REVIEWS_FOR_CREATOR_AVERAGE 개 이상일 때만 값이 있다 */
  average: number | null;
  items: CreatorReview[];
}

// 평균 별점은 후기 3개 이상부터 보여준다 (초안, policy/feedback-and-reviews).
export const MIN_REVIEWS_FOR_CREATOR_AVERAGE = 3;

// 이 크리에이터와 내 브랜드의 관계 (06-1 오른쪽 버튼이 달라진다)
export type CreatorContactState = 'none' | 'requested' | 'room';
