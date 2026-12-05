'use server';

import { getTranslations } from 'next-intl/server';

import { APPLICANT_MOCK_NOW, type TeamNote } from '@/entities/applicant';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

import { NOTE_MAX } from '../model/limits';

// 팀 내부 메모 (API 3-6 addApplicationNote · deleteApplicationNote). 같은 브랜드의 회사·매니저만 보고 크리에이터에게는 어떤 경우에도 안 보인다.
// 메모는 지원에 붙어서 지원자 관리(13)와 크리에이터 관리(14)가 같은 메모를 쓴다. 목업이라 저장은 하지 않는다. TODO(6단계): application_notes 테이블 RPC, 작성자 본인·owner 만 삭제.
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
  return ok({
    id: `n-${crypto.randomUUID()}`,
    authorName: auth.viewer.name,
    body: text,
    at: APPLICANT_MOCK_NOW,
  });
}

export async function deleteTeamNote(
  applicationId: string,
  noteId: string,
): Promise<ActionResult<null>> {
  const auth = await authorize(applicationId);
  if (auth.error) return auth.error;
  if (noteId === '') return fail('NOT_FOUND', (await getTranslations('errors'))('NOT_FOUND'));
  return ok(null);
}
