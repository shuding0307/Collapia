'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState, useTransition } from 'react';

import type { CollaborationStep } from '@/entities/collaboration';
import type { ImageUploadError } from '@/shared/api/uploads/image.client';
import { uploadWarmupProof } from '@/shared/api/uploads/warmupProof.client';
import { isUuid } from '@/shared/lib';
import { Button, Checkbox, Field, Input, Textarea } from '@/shared/ui';

import {
  submitWarmupStep,
  type PhotoMeta,
  type WarmupSubmission,
} from '../api/submitWarmupStep.action';
import { NOTE_MAX, PHOTO_MAX, PHOTO_MAX_BYTES, PHOTO_TYPES } from '../model/limits';

// 고른 사진: 올리기 전에는 파일을, 올린 뒤에는 경로를 가진다 (다시 제출할 때 같은 사진을 또 올리지 않는다)
type PickedPhoto = PhotoMeta & { file?: File };

interface Props {
  collaborationId: string;
  step: CollaborationStep;
  /** 다시 제출이면 버튼 글자가 바뀌고 이전 내용이 채워진다 */
  isResubmit: boolean;
  /** 조건에 동의한 협업만 낼 수 있다 */
  agreementStatus: 'pending' | 'accepted';
  onSubmitted: (submission: WarmupSubmission, submittedOn: string) => void;
}

// 단계 제출 칸: 회사가 켠 것(계정 링크 / 인증 사진 최대 3장 / 설명 500자)만 보인다.
// 계정 링크 옆 "내 프로필 계정 링크에도 추가" 체크, 인증 사진에는 계정 화면만 담고 다른 개인정보는 가리라고 안내한다.
// 실제 협업은 제출할 때 아직 안 올린 사진을 먼저 비공개 버킷에 올리고 그 경로를 넘긴다. 목업 협업은 올리지 않는다.
export function StepSubmitForm({
  collaborationId,
  step,
  isResubmit,
  agreementStatus,
  onSubmitted,
}: Props) {
  const t = useTranslations('myCollabs.step');
  const tErrors = useTranslations('myCollabs.step.errors');
  const [link, setLink] = useState(step.submission?.link ?? '');
  const [addToProfile, setAddToProfile] = useState(true);
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [note, setNote] = useState(step.submission?.note ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [isPending, startTransition] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const requires = step.requires;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      let picked = photos;
      if (isUuid(collaborationId) && requires.includes('photo') && picked.length <= PHOTO_MAX) {
        const uploaded: PickedPhoto[] = [];
        for (const photo of picked) {
          const result =
            photo.path || !photo.file ? null : await uploadWarmupProof(photo.file, collaborationId);
          if (result && 'error' in result) {
            setPhotos(uploaded.concat(picked.slice(uploaded.length)));
            setErrors({ photos: uploadErrorMessage(result.error) });
            setMessage('');
            return;
          }
          uploaded.push(result && 'path' in result ? { ...photo, path: result.path } : photo);
        }
        picked = uploaded;
        setPhotos(uploaded);
      }
      const input = {
        link,
        photos: picked.map((photo) => ({
          name: photo.name,
          size: photo.size,
          type: photo.type,
          path: photo.path,
        })),
        note,
        addToProfile,
      };
      const result = await submitWarmupStep(collaborationId, step.id, input, agreementStatus);
      if (result.ok) onSubmitted(input, result.data.submittedOn);
      else {
        setErrors(result.fieldErrors ?? {});
        setMessage(result.fieldErrors ? '' : result.message);
      }
    });
  }

  function uploadErrorMessage(error: ImageUploadError) {
    if (error === 'INVALID_TYPE') return tErrors('photoType');
    if (error === 'TOO_LARGE') return tErrors('photoSize', { mb: PHOTO_MAX_BYTES / 1024 / 1024 });
    if (error === 'INVALID_IMAGE') return tErrors('photoInvalid');
    return tErrors('photoUploadFailed');
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      {message && (
        <p role="alert" className="text-sm text-danger">
          {message}
        </p>
      )}
      {requires.includes('link') && (
        <div className="flex flex-col gap-2">
          <Field label={t('link')} htmlFor={`link-${step.id}`} error={errors.link}>
            <Input
              id={`link-${step.id}`}
              type="url"
              inputMode="url"
              value={link}
              placeholder="https://www.tiktok.com/@..."
              onChange={(event) => {
                setLink(event.target.value);
                setErrors({});
              }}
            />
          </Field>
          <Checkbox
            label={t('addToProfile')}
            checked={addToProfile}
            onChange={(event) => setAddToProfile(event.target.checked)}
          />
        </div>
      )}
      {requires.includes('photo') && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-neutral-900">
            {t('photos')}{' '}
            <span className="font-normal text-neutral-500">
              {t('photosMax', { max: PHOTO_MAX })}
            </span>
          </p>
          <ul className="flex flex-wrap gap-2">
            {photos.map((photo, index) => (
              <li
                key={`${photo.name}-${index}`}
                className="flex size-20 flex-col items-center justify-center gap-1 rounded-control border border-dashed border-neutral-300 p-1 text-center text-xs text-neutral-600"
              >
                <span className="line-clamp-2 break-all">{photo.name}</span>
                <button
                  type="button"
                  className="underline underline-offset-2"
                  onClick={() => setPhotos((current) => current.filter((_, i) => i !== index))}
                >
                  {t('removePhoto')}
                </button>
              </li>
            ))}
            {photos.length < PHOTO_MAX && (
              <li>
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="flex size-20 items-center justify-center rounded-control border border-dashed border-neutral-300 text-xs text-neutral-600 hover:border-neutral-500"
                >
                  {t('addPhoto')}
                </button>
              </li>
            )}
          </ul>
          <input
            ref={fileInput}
            type="file"
            accept={PHOTO_TYPES.join(',')}
            multiple
            hidden
            onChange={(event) => {
              const picked = Array.from(event.target.files ?? []).map((file) => ({
                name: file.name,
                size: file.size,
                type: file.type,
                file,
              }));
              setPhotos((current) => [...current, ...picked]);
              setErrors({});
              event.target.value = '';
            }}
          />
          <p className="text-xs text-neutral-500">{t('photoHint')}</p>
          {errors.photos && (
            <p role="alert" className="text-xs text-danger">
              {errors.photos}
            </p>
          )}
        </div>
      )}
      {requires.includes('note') && (
        <Field
          label={t('note')}
          htmlFor={`note-${step.id}`}
          error={errors.note}
          hint={t('noteCount', { count: note.length, max: NOTE_MAX })}
        >
          <Textarea
            id={`note-${step.id}`}
            rows={3}
            value={note}
            maxLength={NOTE_MAX}
            placeholder={t('notePlaceholder')}
            onChange={(event) => {
              setNote(event.target.value);
              setErrors({});
            }}
          />
        </Field>
      )}
      <Button
        type="submit"
        variant={isResubmit ? 'primary' : 'secondary'}
        disabled={isPending}
        className="self-start"
      >
        {isPending ? t('submitting') : isResubmit ? t('resubmit') : t('submit')}
      </Button>
    </form>
  );
}
