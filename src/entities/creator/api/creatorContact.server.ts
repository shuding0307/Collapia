import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { isUuid } from '@/shared/lib';

import {
  MIN_REVIEWS_FOR_CREATOR_AVERAGE,
  type CreatorContactState,
  type CreatorReview,
  type CreatorReviewSummary,
} from '../model/review';
import {
  getCreatorContactState,
  getMockCreatorByHandle,
  listCreatorReviews as listMockCreatorReviews,
} from './getCreatorByHandle.query';

export interface CreatorContact {
  state: CreatorContactState;
  /** 열린 방이면 그 방 id (목업은 없음) */
  conversationId: string | null;
}

// 크리에이터 프로필 주소로 크리에이터 id (DB 크리에이터만. 목업 크리에이터는 null)
export async function getCreatorIdByHandle(handle: string): Promise<string | null> {
  if (await getMockCreatorByHandle(handle)) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('creator_profiles')
    .select('profile_id')
    .eq('handle', handle)
    .maybeSingle();
  return data?.profile_id ?? null;
}

// 이 브랜드와 크리에이터의 채팅 관계 (방은 브랜드 ↔ 크리에이터 단위, ADR-0015): 열린 방 / 요청 대기 / 없음.
// 거절·만료된 요청과 차단된 방은 "없음"으로 보고, 다시 보낼 때 RPC 가 막을 것을 막는다. RLS 로 그 브랜드 멤버에게만 읽힌다.
export async function getCreatorContact(handle: string, orgId: string): Promise<CreatorContact> {
  if (await getMockCreatorByHandle(handle)) {
    return { state: await getCreatorContactState(handle, orgId), conversationId: null };
  }
  const creatorId = isUuid(orgId) ? await getCreatorIdByHandle(handle) : null;
  if (!creatorId) return { state: 'none', conversationId: null };
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('conversations')
    .select('id, status, blocked_by')
    .eq('org_id', orgId)
    .eq('creator_id', creatorId)
    .maybeSingle();
  if (!data || data.blocked_by) return { state: 'none', conversationId: null };
  if (data.status === 'active') return { state: 'room', conversationId: data.id };
  if (data.status === 'pending') return { state: 'requested', conversationId: null };
  return { state: 'none', conversationId: null };
}

function toSeoulDay(iso: string | null) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(iso ? new Date(iso) : new Date(0));
}

// 크리에이터 프로필의 브랜드 → 크리에이터 후기. 프로필 전체를 볼 수 있는 사람(본인·인증된 회사·매니저·관리자·지원받은 브랜드)에게만
// list_creator_reviews 가 공개된·숨기지 않은 후기를 돌려준다 (로그인 세션으로 부른다). 목업 크리에이터는 목업 후기.
export async function listCreatorReviews(handle: string): Promise<CreatorReviewSummary> {
  if (await getMockCreatorByHandle(handle)) return listMockCreatorReviews(handle);
  const creatorId = await getCreatorIdByHandle(handle);
  if (!creatorId) return { count: 0, average: null, items: [] };
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.rpc('list_creator_reviews', { p_creator_id: creatorId });
  const items = (data ?? []).map((row): CreatorReview => ({
    id: row.id,
    brandName: row.brand_name,
    jobTitle: row.job_title ?? '',
    rating: row.rating as CreatorReview['rating'],
    body: row.body ?? '',
    createdOn: toSeoulDay(row.published_at),
  }));
  const average =
    items.length >= MIN_REVIEWS_FOR_CREATOR_AVERAGE
      ? Math.round((items.reduce((sum, item) => sum + item.rating, 0) / items.length) * 10) / 10
      : null;
  return { count: items.length, average, items };
}
