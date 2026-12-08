'use server';

import { getTranslations } from 'next-intl/server';

import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { fail, isUuid, ok, type ActionResult } from '@/shared/lib';

// 관심 공고 저장·해제 (API 3-5 saveJob · unsaveJob). 크리에이터 본인만 (RLS: 본인 행만 넣고 지울 수 있다).
// 미리보기 역할이나 목업 공고는 저장하지 않고 화면 상태만 바꾼다.
export async function setJobSaved(
  jobId: string,
  saved: boolean,
): Promise<ActionResult<{ saved: boolean }>> {
  const [tErrors, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'creator') return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  if (typeof jobId !== 'string' || jobId === '') {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'));
  }
  if (!isUuid(viewer.id) || !isUuid(jobId)) return ok({ saved });

  const supabase = await createSupabaseServerClient();
  const { error } = saved
    ? await supabase
        .from('saved_jobs')
        .upsert(
          { creator_id: viewer.id, job_id: jobId },
          { onConflict: 'creator_id,job_id', ignoreDuplicates: true },
        )
    : await supabase.from('saved_jobs').delete().eq('creator_id', viewer.id).eq('job_id', jobId);
  if (error) {
    // 없는 공고(외래 키)
    return fail(
      error.code === '23503' ? 'NOT_FOUND' : 'INTERNAL',
      tErrors(error.code === '23503' ? 'NOT_FOUND' : 'INTERNAL'),
    );
  }
  return ok({ saved });
}
