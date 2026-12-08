import 'server-only';

import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';

import { MIN_REVIEWS_FOR_AVERAGE, type OrgReview, type OrgReviewSummary } from '../model/types';

function toSeoulDay(iso: string | null) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(iso ? new Date(iso) : new Date(0));
}

// 브랜드 페이지의 크리에이터 → 브랜드 후기 (policy/feedback-and-reviews: 누구나 본다).
// list_org_reviews 는 anon 이 직접 부를 수 없어서(SECURITY 3장) 비로그인 방문자도 보도록 service role 로 부른다.
// 함수가 공개된·숨기지 않은 후기의 공개 칸(이름·공고·별점·내용·날짜)만 돌려준다 (보수 응답 없음).
export async function readOrgReviews(orgId: string): Promise<OrgReviewSummary> {
  const { data } = await createSupabaseAdminClient().rpc('list_org_reviews', { p_org_id: orgId });
  const items = (data ?? []).map((row): OrgReview => ({
    id: row.id,
    creatorName: row.creator_name,
    jobTitle: row.job_title ?? '',
    rating: row.rating as OrgReview['rating'],
    body: row.body ?? '',
    createdOn: toSeoulDay(row.published_at),
  }));
  const average =
    items.length >= MIN_REVIEWS_FOR_AVERAGE
      ? Math.round((items.reduce((sum, review) => sum + review.rating, 0) / items.length) * 10) / 10
      : null;
  return { count: items.length, average, items };
}

// 브랜드 둘러보기 카드의 후기 수·평균 (평균은 후기가 3개 이상일 때만). 같은 이유로 service role 로 부른다.
export async function readOrgReviewStats(
  orgIds: string[],
): Promise<Map<string, { count: number; average: number | null }>> {
  if (orgIds.length === 0) return new Map();
  const { data } = await createSupabaseAdminClient().rpc('org_review_stats', {
    p_org_ids: orgIds,
  });
  return new Map(
    (data ?? []).map((row) => [
      row.org_id,
      {
        count: row.review_count,
        average: row.review_count >= MIN_REVIEWS_FOR_AVERAGE ? Number(row.average) : null,
      },
    ]),
  );
}
