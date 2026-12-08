import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';

// 크리에이터가 이 공고를 관심 공고로 저장했는지 (RLS: 본인 행만 읽힌다)
export async function readIsJobSaved(creatorId: string, jobId: string): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('saved_jobs')
    .select('job_id')
    .eq('creator_id', creatorId)
    .eq('job_id', jobId)
    .maybeSingle();
  return data !== null;
}
