import 'server-only';

import { cacheLife } from 'next/cache';

import { createSupabasePublicClient } from '@/shared/api/supabase/public';

// sitemap 에 넣을 공개 주소 목록 (policy/crawling 페이지별 범위). 익명 클라이언트로 읽어서 RLS 가 비공개를 걸러 준다.
// 한 종류당 5,000개까지, 두 언어를 곱해도 sitemap 한 파일의 한도(5만 개) 안이다. 1시간 캐시.
const PER_KIND_LIMIT = 5000;

export interface SitemapEntries {
  jobs: { id: string; updatedAt: string }[];
  brands: { slug: string; updatedAt: string }[];
  creators: { handle: string; updatedAt: string }[];
}

export async function readSitemapEntries(): Promise<SitemapEntries> {
  'use cache';
  cacheLife('hours');
  const supabase = createSupabasePublicClient();
  const [jobs, brands, creators] = await Promise.all([
    supabase
      .from('jobs')
      .select('id, updated_at')
      .eq('status', 'open')
      .order('published_at', { ascending: false })
      .limit(PER_KIND_LIMIT),
    supabase
      .from('organizations')
      .select('slug, updated_at')
      .order('created_at', { ascending: false })
      .limit(PER_KIND_LIMIT),
    // 크리에이터는 공개이면서 "검색엔진에 내 프로필 노출" 을 켠 사람만
    supabase
      .from('creator_profiles')
      .select('handle, updated_at')
      .eq('is_public', true)
      .eq('search_indexable', true)
      .limit(PER_KIND_LIMIT),
  ]);
  return {
    jobs: (jobs.data ?? []).map((row) => ({ id: row.id, updatedAt: row.updated_at })),
    brands: (brands.data ?? []).map((row) => ({ slug: row.slug, updatedAt: row.updated_at })),
    creators: (creators.data ?? []).map((row) => ({
      handle: row.handle,
      updatedAt: row.updated_at,
    })),
  };
}
