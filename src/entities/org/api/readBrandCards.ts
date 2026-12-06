import 'server-only';

import { connection } from 'next/server';

import { createSupabasePublicClient } from '@/shared/api/supabase/public';

import type { BrandCard } from '../model/brandDirectory';
import { INDUSTRY_KEYS } from '../model/industries';

function toIndustryKey(value: string | null) {
  return (INDUSTRY_KEYS as readonly string[]).includes(value ?? '') ? (value as string) : 'other';
}

// 17 브랜드 둘러보기에 쓸 실제 브랜드 카드 (익명으로 읽는다: 브랜드와 게시 중 공고는 누구나 본다).
// TODO(5단계 후반): 검색·필터·정렬·페이지를 DB 쿼리로 내리고, 후기 수·평균 별점을 채운다. 지금은 목업과 합쳐 같은 코드로 거르려고 한 번에 가져온다.
export async function readBrandCards(): Promise<BrandCard[]> {
  await connection();
  const supabase = createSupabasePublicClient();
  const [orgs, jobs] = await Promise.all([
    supabase
      .from('organizations')
      .select('id, slug, name, industry, country, verification_status')
      .limit(500),
    supabase
      .from('jobs')
      .select('org_id, published_at')
      .eq('status', 'open')
      .not('published_at', 'is', null)
      .limit(2000),
  ]);

  const stats = new Map<string, { count: number; latest: string }>();
  for (const job of jobs.data ?? []) {
    const day = (job.published_at ?? '').slice(0, 10);
    const current = stats.get(job.org_id) ?? { count: 0, latest: '' };
    stats.set(job.org_id, {
      count: current.count + 1,
      latest: day > current.latest ? day : current.latest,
    });
  }

  return (orgs.data ?? []).map((org) => ({
    slug: org.slug,
    name: org.name,
    industry: toIndustryKey(org.industry),
    country: org.country ?? 'KR',
    openJobCount: stats.get(org.id)?.count ?? 0,
    reviewCount: 0,
    average: null,
    latestJobOn: stats.get(org.id)?.latest ?? '',
    isVerified: org.verification_status === 'verified',
  }));
}
