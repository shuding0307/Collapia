'use server';

import { getTranslations } from 'next-intl/server';

import { APPLICANT_MOCK_NOW, type TeamNote } from '@/entities/applicant';
import { toSeoulMinute } from '@/entities/applicant/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { fail, isUuid, ok, type ActionResult } from '@/shared/lib';

import { NOTE_MAX } from '../model/limits';

// 팀 내부 메모 (API 3-6 addApplicationNote · deleteApplicationNote). 같은 브랜드의 회사·매니저만 보고 크리에이터에게는 어떤 경우에도 안 보인다.
// 메모는 지원에 붙어서 지원자 관리(13)와 크리에이터 관리(14)가 같은 메모를 쓴다.
// 실제 지원(uuid)은 application_notes 에 바로 쓴다 (한 테이블 쓰기라 RLS 로 막는다: 그 공고 브랜드 멤버만 쓰고, 지우기는 작성자 본인만). 목업 지원은 저장하지 않는다.
async function authorize(applicationId: string) {
  const [t, viewer] = await Promise.all([getTranslations('errors'), getViewer()]);
  if (!viewer) return { error: fail('UNAUTHENTICATED', t('UNAUTHENTICATED')) };
  if (viewer.role !== 'company' && viewer.role !== 'manager') {
    return { error: fail('FORBIDDEN', t('FORBIDDEN')) };
  }
  if (applicationId === '') return { error: fail('NOT_FOUND', t('NOT_FOUND')) };
  return { error: null, viewer };
}

export async function addTeamNote(
  applicationId: string,
  body: string,
): Promise<ActionResult<TeamNote>> {
  const auth = await authorize(applicationId);
  if (auth.error) return auth.error;
  const [tErrors, t] = await Promise.all([
    getTranslations('errors'),
    getTranslations('applicants.notes.errors'),
  ]);
  const text = body.trim();
  if (text === '') {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), { body: t('required') });
  }
  if (text.length > NOTE_MAX) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
      body: t('tooLong', { max: NOTE_MAX }),
    });
  }

  if (!isUuid(applicationId)) {
    return ok({
      id: `n-${crypto.randomUUID()}`,
      authorName: auth.viewer.name,
      body: text,
      at: APPLICANT_MOCK_NOW,
    });
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('application_notes')
    .insert({ application_id: applicationId, author_id: auth.viewer.id, body: text })
    .select('id, created_at')
    .single();
  // RLS 에 막히면 그 브랜드의 지원이 아니다
  if (error || !data) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  return ok({
    id: data.id,
    authorName: auth.viewer.name,
    body: text,
    at: toSeoulMinute(data.created_at),
    isMine: true,
  });
}

export async function deleteTeamNote(
  applicationId: string,
  noteId: string,
): Promise<ActionResult<null>> {
  const auth = await authorize(applicationId);
  if (auth.error) return auth.error;
  const tErrors = await getTranslations('errors');
  if (noteId === '') return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  if (!isUuid(applicationId) || !isUuid(noteId)) return ok(null);

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('application_notes')
    .delete()
    .eq('id', noteId)
    .eq('application_id', applicationId)
    .select('id');
  if (error) return fail('INTERNAL', tErrors('INTERNAL'));
  // 지운 행이 없으면 남이 쓴 메모이거나 없는 메모
  if (!data || data.length === 0) return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  return ok(null);
}
