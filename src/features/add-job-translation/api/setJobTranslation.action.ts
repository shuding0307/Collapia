'use server';

import { getTranslations } from 'next-intl/server';

import type { AdminJobLang, AdminJobLangVersion } from '@/entities/admin';
import { getAdminJob } from '@/entities/admin/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

// 공고 한도와 같다 (jobs.title_en·title_ko · brief_en·brief_ko check, create-job JOB_LIMITS)
const TITLE_MAX = 100;
const BRIEF_MAX = 5000;

function errorCodeOf(message: string): ErrorCode {
  return (ERROR_CODES as readonly string[]).includes(message) ? (message as ErrorCode) : 'INTERNAL';
}

// 관리자가 공고의 빈 언어 버전을 번역해 올린다 · 고친다 · 지운다 (A3 공고 관리, 2026-12-15). 제목 · 브리프 둘 다 넣거나 둘 다 비운다(지우기).
// 회사가 쓴 버전은 건드리지 않는다. 실제 공고는 set_job_translation RPC (관리자 확인, 임시저장 제외, audit_logs).
// 목업 공고는 저장하지 않고 결과만 돌려준다.
export async function setJobTranslation(
  jobId: string,
  lang: AdminJobLang,
  input: { title: string; brief: string },
): Promise<ActionResult<{ version: AdminJobLangVersion | null }>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('adminJobs.translation'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'admin') return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  const job = await getAdminJob(jobId);
  if (!job) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  if (job.status === 'draft') return fail('INVALID_TRANSITION', t('draft'));
  if (job.versions[lang]?.source === 'brand') return fail('INVALID_TRANSITION', t('brandVersion'));

  const title = input.title.trim();
  const brief = input.brief.trim();
  const fieldErrors: Record<string, string> = {};
  if (title === '' && brief !== '') fieldErrors.title = t('pair');
  if (brief === '' && title !== '') fieldErrors.brief = t('pair');
  if (title.length > TITLE_MAX) fieldErrors.title = t('tooLong', { max: TITLE_MAX });
  if (brief.length > BRIEF_MAX) fieldErrors.brief = t('tooLong', { max: BRIEF_MAX });
  if (Object.keys(fieldErrors).length > 0) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), fieldErrors);
  }

  if (isUuid(jobId)) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc('set_job_translation', {
      p_job_id: jobId,
      p_lang: lang,
      p_title: title,
      p_brief: brief,
    });
    if (error) {
      const code = errorCodeOf(error.message);
      if (code !== 'INVALID_TRANSITION') return fail(code, tErrors(code));
      return fail(code, error.details === 'brand_version' ? t('brandVersion') : t('draft'));
    }
  }
  return ok({ version: title === '' ? null : { title, brief, source: 'admin' } });
}
