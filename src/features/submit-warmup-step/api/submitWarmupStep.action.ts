'use server';

import { getTranslations } from 'next-intl/server';

import { COLLABORATION_MOCK_DAY } from '@/entities/collaboration';
import { getCreatorCollaboration } from '@/entities/collaboration/server';
import { getViewer } from '@/entities/viewer';
import { fail, ok, type ActionResult } from '@/shared/lib';

import { isSocialLink, NOTE_MAX, PHOTO_MAX, PHOTO_MAX_BYTES, PHOTO_TYPES } from '../model/limits';

export interface PhotoMeta {
  name: string;
  size: number;
  type: string;
}

export interface WarmupSubmission {
  link: string;
  photos: PhotoMeta[];
  note: string;
  addToProfile: boolean;
}

// 활동 계정 등록·웜업 단계 제출 (API 3-11 submitWarmupStep). 크리에이터 본인만, 조건에 동의한 협업의 제출 전·보완 요청 단계만.
// 회사가 켠 제출물만 받는다 (계정 링크 / 인증 사진 3장 / 설명 500자). 목업이라 파일 업로드·저장은 하지 않는다.
// TODO(4·6단계): 인증 사진 업로드(비공개 버킷), submit_warmup_step RPC, "내 프로필 계정 링크에도 추가"(social_accounts), 회사 알림.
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
  // 목업은 서버가 화면에서 한 동의를 기억하지 못해서 화면의 현재 동의 상태를 받아 검사한다. TODO(6단계): DB 의 동의 기록으로 검사한다.
  if (agreementStatus === 'pending') {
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
  return ok({ submittedOn: COLLABORATION_MOCK_DAY });
}
