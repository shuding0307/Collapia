'use server';

import { getTranslations } from 'next-intl/server';

import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

// 게시 중인 공고 마감 (API 3-5 closeJob). 그 브랜드 멤버만, close_job RPC 가 상태를 확인하고 진행 중 지원자에게 알린다.
// 목업 공고(가짜 id)는 바꾸지 않고 성공만 돌려준다.
export async function closeJob(jobId: string): Promise<ActionResult<null>> {
  const [tErrors, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'company' && viewer.role !== 'manager') {
    return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  }
  if (typeof jobId !== 'string' || jobId === '') {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'));
  }
  if (!isUuid(jobId)) return ok(null);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('close_job', { p_job_id: jobId });
  if (error) {
    const code: ErrorCode = (ERROR_CODES as readonly string[]).includes(error.message)
      ? (error.message as ErrorCode)
      : 'INTERNAL';
    return fail(code, tErrors(code));
  }
  return ok(null);
}
