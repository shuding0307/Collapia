import 'server-only';

import { createSupabaseServerClient } from '@/shared/api/supabase/server';

// 게시한 공고를 지금 고칠 수 있는지: 게시 중이고, 운영팀이 숨기지 않았고, 지원이 하나도 없을 때 (취소·만료된 지원도 지원이다).
// 그 브랜드 멤버에게 쓰는 확인이다 (지원 행은 멤버와 지원자 본인에게만 보인다). 실제로 막는 건 DB 의 update_open_job 이고,
// 이 함수는 수정 버튼과 수정 화면을 보여줄지 정하는 데만 쓴다.
export async function canEditOpenJob(jobId: string): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  const { data: job } = await supabase
    .from('jobs')
    .select('status, hidden_at')
    .eq('id', jobId)
    .maybeSingle();
  if (!job || job.status !== 'open' || job.hidden_at !== null) return false;
  const { count } = await supabase
    .from('applications')
    .select('id', { count: 'exact', head: true })
    .eq('job_id', jobId);
  return count === 0;
}
