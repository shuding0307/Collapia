import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';

import {
  CREATOR_CATEGORIES,
  type CreatorCategory,
  type FaceVisibility,
  type SocialPlatform,
} from '../model/types';
import {
  CREATORS_PER_PAGE,
  type CreatorSearchCard,
  type CreatorSearchFilters,
} from '../model/search';

import type { CreatorSearchResult } from './searchCreators.query';

function isCategory(value: string): value is CreatorCategory {
  return (CREATOR_CATEGORIES as readonly string[]).includes(value);
}

// 크리에이터 찾기: search_creators RPC (인증된 회사·매니저만, 공개·활성 크리에이터의 기본 정보만, 하루 50페이지 한도).
// 한도를 넘으면 목록 대신 limited 를 돌려준다. 그 밖의 오류는 던진다.
export async function readSearchCreators(
  filters: CreatorSearchFilters,
): Promise<CreatorSearchResult & { limited: boolean }> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc('search_creators', {
    p_q: filters.q || undefined,
    p_categories: filters.categories,
    p_platforms: filters.platforms,
    p_country: filters.country ?? undefined,
    p_language: filters.language ?? undefined,
    p_face: filters.face ?? undefined,
    p_page: filters.page,
  });
  if (error) {
    if (error.message === 'RATE_LIMITED') {
      return { items: [], total: 0, page: filters.page, totalPages: 1, limited: true };
    }
    throw new Error(error.message);
  }

  const rows = data ?? [];
  const total = Number(rows[0]?.total_count ?? 0);
  const items = rows.map((row): CreatorSearchCard => ({
    id: row.handle,
    displayName: row.display_name ?? '',
    country: row.country ?? 'KR',
    languages: row.languages,
    categories: row.categories.filter(isCategory),
    faceVisibility: row.face_visibility as FaceVisibility,
    platforms: row.platforms as SocialPlatform[],
    headline: row.headline,
  }));
  return {
    items,
    total,
    page: rows[0]?.page ?? 1,
    totalPages: Math.max(1, Math.ceil(total / CREATORS_PER_PAGE)),
    limited: false,
  };
}

// 모바일 필터 시트의 "n명 보기" 숫자. 명단은 주지 않고 열람 한도에도 세지 않는다 (count_creators).
export async function readCountCreators(filters: CreatorSearchFilters): Promise<number> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc('count_creators', {
    p_q: filters.q || undefined,
    p_categories: filters.categories,
    p_platforms: filters.platforms,
    p_country: filters.country ?? undefined,
    p_language: filters.language ?? undefined,
    p_face: filters.face ?? undefined,
  });
  if (error) throw new Error(error.message);
  return Number(data ?? 0);
}
