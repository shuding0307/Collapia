'use server';

import { getTranslations } from 'next-intl/server';

import { collaborationToday } from '@/entities/collaboration';
import { getCreatorCollaboration } from '@/entities/collaboration/server';
import { getViewer } from '@/entities/viewer';
import { createSupabaseServerClient } from '@/shared/api/supabase/server';
import { ERROR_CODES, fail, isUuid, ok, type ActionResult, type ErrorCode } from '@/shared/lib';

import { isSocialLink, NOTE_MAX, PHOTO_MAX, PHOTO_MAX_BYTES, PHOTO_TYPES } from '../model/limits';

export interface PhotoMeta {
  name: string;
  size: number;
  type: string;
  /** 올린 뒤의 warmup-proofs 경로 (실제 협업만. 목업 협업은 올리지 않는다) */
  path?: string;
}

export interface WarmupSubmission {
  link: string;
  photos: PhotoMeta[];
  note: string;
  addToProfile: boolean;
}

// 활동 계정 등록·웜업 단계 제출 (API 3-11 submitWarmupStep). 크리에이터 본인만, 조건에 동의한 협업의 제출 전·보완 요청 단계만.
// 회사가 켠 제출물만 받는다 (계정 링크 / 인증 사진 3장 / 설명 500자).
// 실제 협업은 submit_warmup_step RPC ("내 프로필 계정 링크에도 추가", 모든 단계를 내면 확인 단계로 넘기고 회사에 알림). 목업 협업은 저장하지 않는다.
// 인증 사진은 화면이 먼저 warmup-proofs 비공개 버킷에 올리고(/api/uploads, 검증·재인코딩) 그 경로를 넘긴다.
export async function submitWarmupStep(
  collaborationId: string,
  stepId: string,
  input: WarmupSubmission,
  agreementStatus: 'pending' | 'accepted',
): Promise<ActionResult<{ submittedOn: string }>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations('errors'),
    getTranslations('myCollabs.step.errors'),
    getViewer(),
  ]);
  if (!viewer) return fail('UNAUTHENTICATED', tErrors('UNAUTHENTICATED'));
  if (viewer.role !== 'creator') return fail('FORBIDDEN', tErrors('FORBIDDEN'));
  const collaboration = await getCreatorCollaboration(collaborationId, {
    id: viewer.id,
    handle: viewer.profileHref?.split('/').pop() ?? '',
  });
  if (!collaboration) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  const step = collaboration.steps.find((item) => item.id === stepId);
  if (!step) return fail('NOT_FOUND', tErrors('NOT_FOUND'));
  // 목업은 서버가 화면에서 한 동의를 기억하지 못해서 화면의 현재 동의 상태를 받아 검사한다. 실제 협업은 DB 의 동의 상태로 검사한다.
  const isReal = isUuid(collaborationId);
  if ((isReal ? collaboration.agreement.status : agreementStatus) !== 'accepted') {
    return fail('INVALID_TRANSITION', t('agreementFirst'));
  }

  const issues: Record<string, string> = {};
  if (step.requires.includes('link') && !isSocialLink(input.link)) {
    issues.link = input.link.trim() === '' ? t('linkRequired') : t('linkInvalid');
  }
  if (step.requires.includes('photo')) {
    if (input.photos.length === 0) issues.photos = t('photoRequired');
    else if (input.photos.length > PHOTO_MAX) issues.photos = t('photoTooMany', { max: PHOTO_MAX });
    else if (
      input.photos.some((photo) => !(PHOTO_TYPES as readonly string[]).includes(photo.type))
    ) {
      issues.photos = t('photoType');
    } else if (input.photos.some((photo) => photo.size > PHOTO_MAX_BYTES)) {
      issues.photos = t('photoSize', { mb: PHOTO_MAX_BYTES / 1024 / 1024 });
    }
  }
  if (step.requires.includes('note')) {
    const note = input.note.trim();
    if (note === '') issues.note = t('noteRequired');
    else if (note.length > NOTE_MAX) issues.note = t('noteTooLong', { max: NOTE_MAX });
  }
  if (Object.keys(issues).length > 0) {
    return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), issues);
  }

  if (isReal) {
    const photoPaths = step.requires.includes('photo')
      ? input.photos.map((photo) => photo.path ?? '')
      : [];
    if (photoPaths.some((path) => path === '')) {
      return fail('VALIDATION_FAILED', tErrors('VALIDATION_FAILED'), {
        photos: t('photoUploadFailed'),
      });
    }
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc('submit_warmup_step', {
      p_step_id: stepId,
      p_account_url: step.requires.includes('link') ? input.link.trim() : undefined,
      p_photo_paths: photoPaths,
      p_note: step.requires.includes('note') ? input.note.trim() : undefined,
      p_add_to_profile: step.requires.includes('link') && input.addToProfile,
    });
    if (error) {
      const code = errorCodeOf(error.message);
      const field = code === 'VALIDATION_FAILED' ? RPC_FIELDS[error.details] : undefined;
      if (field) return fail(code, tErrors(code), { [field.field]: t(field.message) });
      return fail(code, tErrors(code));
    }
  }
  return ok({ submittedOn: collaborationToday(collaborationId) });
}

function errorCodeOf(message: string): ErrorCode {
  return (ERROR_CODES as readonly string[]).includes(message) ? (message as ErrorCode) : 'INTERNAL';
}

// submit_warmup_step 의 VALIDATION_FAILED detail → 입력 칸
const RPC_FIELDS: Record<
  string,
  { field: string; message: 'linkInvalid' | 'photoRequired' | 'noteRequired' }
> = {
  account_url: { field: 'link', message: 'linkInvalid' },
  photo_paths: { field: 'photos', message: 'photoRequired' },
  note: { field: 'note', message: 'noteRequired' },
};
