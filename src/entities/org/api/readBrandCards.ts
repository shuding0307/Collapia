import 'server-only';

import { connection } from 'next/server';

import { createSupabasePublicClient } from '@/shared/api/supabase/public';
import { getAvatarUrl } from '@/shared/api/uploads/avatar';
import { REVIEWS_ENABLED } from '@/shared/config/features';

import type { BrandCard, BrandFilters } from '../model/brandDirectory';
import { INDUSTRY_KEYS } from '../model/industries';
import { readOrgReviewStats } from './readOrgReviews';

export type DbBrandCard = BrandCard & { orgId: string };

function toIndustryKey(value: string | null) {
  return (INDUSTRY_KEYS as readonly string[]).includes(value ?? '') ? (value as string) : 'other';
}

// LIKE 의 와일드카드(% _)와 이스케이프 문자를 글자 그대로 찾게 한다.
function likePattern(keyword: string) {
  return `%${keyword.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

// 17 브랜드 둘러보기: 브랜드를 검색·필터·정렬해 앞에서부터 limit 개와 전체 개수를 돌려준다 (익명으로 읽는다, limit 0 이면 개수만).
// 진행 중 공고 수·마지막 게시 시각은 jobs 트리거가 고치는 organizations 컬럼이다. 정렬은 searchBrands.query 의 compareBrands 와 같다.
// 후기 수·평균 별점은 채우지 않는다 (화면에 보일 브랜드만 withReviewStats 로).
export async function searchBrandCards(
  filters: BrandFilters,
  limit: number,
): Promise<{ brands: DbBrandCard[]; total: number }> {
  await connection();
  let query = createSupabasePublicClient()
    .from('organizations')
    .select(
      'id, slug, name, logo_path, industry, country, country_text, verification_status, open_job_count, latest_job_at',
      {
        count: 'exact',
        head: limit === 0,
      },
    );
  // 이름은 공백을 빼고 대소문자 없이 찾는다 (name_normalized 와 같은 규칙)
  const keyword = filters.q.replace(/\s+/g, '').toLowerCase();
  if (keyword) query = query.ilike('name_normalized', likePattern(keyword));
  // 업종이 목록에 없는 값이거나 비어 있으면 "기타", 국가가 비어 있으면 KR 로 보여 준다 (카드와 같게)
  if (filters.industry === 'other') {
    query = query.or(`industry.is.null,industry.not.in.(${INDUSTRY_KEYS.join(',')})`);
  } else if (filters.industry) {
    query = query.eq('industry', filters.industry);
  }
  if (filters.country === 'KR') query = query.or('country.is.null,country.eq.KR');
  else if (filters.country) query = query.eq('country', filters.country);
  if (filters.verifiedOnly) query = query.eq('verification_status', 'verified');
  if (filters.hasJobsOnly) query = query.gt('open_job_count', 0);

  if (filters.sort === 'jobs') query = query.order('open_job_count', { ascending: false });
  query = query
    .order('latest_job_at', { ascending: false, nullsFirst: false })
    .order('name', { ascending: true });

  const { data, count } = await (limit > 0 ? query.range(0, limit - 1) : query);
  return {
    brands: (data ?? []).map((org) => ({
      orgId: org.id,
      slug: org.slug,
      name: org.name,
      logoUrl: getAvatarUrl(org.logo_path),
      industry: toIndustryKey(org.industry),
      country: org.country ?? 'KR',
      countryText: org.country_text,
      openJobCount: org.open_job_count,
      reviewCount: 0,
      average: null,
      latestJobOn: (org.latest_job_at ?? '').slice(0, 10),
      isVerified: org.verification_status === 'verified',
    })),
    total: count ?? 0,
  };
}

// DB 브랜드의 후기 수·평균 별점을 채운다 (공개 후기에서 센다, 목업 브랜드는 그대로).
export async function withReviewStats(cards: (BrandCard | DbBrandCard)[]): Promise<BrandCard[]> {
  const ids = cards.flatMap((card) => ('orgId' in card ? [card.orgId] : []));
  const reviews = REVIEWS_ENABLED ? await readOrgReviewStats(ids) : new Map();
  return cards.map((card) => {
    if (!('orgId' in card)) return card;
    const { orgId, ...rest } = card;
    return {
      ...rest,
      reviewCount: reviews.get(orgId)?.count ?? 0,
      average: reviews.get(orgId)?.average ?? null,
    };
  });
}
