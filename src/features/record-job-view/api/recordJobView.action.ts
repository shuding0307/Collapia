'use server';

import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { isUuid } from '@/shared/lib';

// 공고 상세 조회 기록 (record_job_view RPC). 화면에는 보여주지 않고 쌓기만 한다.
// 로그인한 실제 계정만 세고, 같은 사람의 같은 날 중복·그 브랜드 멤버·숨긴 공고는 RPC 가 거른다.
// 기록이 실패해도 보는 사람에게는 영향이 없어야 해서 결과를 돌려주지 않는다.
export async function recordJobView(jobId: string): Promise<void> {
  if (!isUuid(jobId)) return;
  const viewer = await getViewer();
  if (!viewer || !isUuid(viewer.id)) return;
  const supabase = await createSupabaseServerClient();
  await supabase.rpc('record_job_view', { p_job_id: jobId });
}
