import { MOCK_REVIEWS } from './mockOrgs';
import { MIN_REVIEWS_FOR_AVERAGE, type OrgReviewSummary } from '../model/types';

// 목업: 공개된 크리에이터 → 브랜드 후기. 평균 별점은 후기가 3개 이상일 때만 돌려준다 (API 3-9 listOrgReviews).
export async function listOrgReviews(orgId: string): Promise<OrgReviewSummary> {
  const items = [...(MOCK_REVIEWS[orgId] ?? [])].sort((a, b) =>
    b.createdOn.localeCompare(a.createdOn),
  );
  const average =
    items.length >= MIN_REVIEWS_FOR_AVERAGE
      ? Math.round((items.reduce((sum, review) => sum + review.rating, 0) / items.length) * 10) / 10
      : null;
  return { count: items.length, average, items };
}
