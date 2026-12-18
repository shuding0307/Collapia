'use server';

import { getTranslations } from 'next-intl/server';

import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { fail, isUuid, ok, type ActionResult } from '@/shared/lib';

// 임시저장 공고 삭제. 게시한 공고는 삭제할 수 없고 마감만 한다 (policy/jobs-and-applications, 2026-12-18).
// RLS(jobs_delete_draft)가 임시저장 · 그 브랜드 멤버만 허용하고, 질문 · 웜업 단계는 공고와 함께 지워진다.
// 목업 공고(가짜 id)는 바꾸지 않고 성공만 돌려준다.
export async function deleteJobDraft(jobId: string): Promise<ActionResult<null>> {
  const [tErrors, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'company' && viewer.role !== 'manager') {
    return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  }
  if (typeof jobId !== 'string' || jobId === '') {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'));
  }
  if (!isUuid(jobId) || !isUuid(viewer.id)) return ok(null);

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('jobs')
    .delete()
    .eq('id', jobId)
    .eq('status', 'draft')
    .select('id');
  if (error) return fail('INTERNAL', tErrors('INTERNAL'));
  // 게시된 공고이거나 내 브랜드 공고가 아니면 지워진 행이 없다
  if (!data || data.length === 0) return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  return ok(null);
}
