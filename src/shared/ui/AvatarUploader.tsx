'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState, useTransition } from 'react';

import { uploadAvatar } from '@/shared/api/uploads/avatar.client';
import { useRouter } from '@/shared/i18n';
import type { ActionResult } from '@/shared/lib';

import { Avatar } from './Avatar';
import { Button } from './Button';

interface Props {
  name: string;
  avatarUrl: string | null;
  /** 올린 사진 경로(또는 지우기 null)를 내 프로필에 연결하는 서버 액션 */
  onSave: (path: string | null) => Promise<ActionResult<{ avatarUrl: string | null }>>;
  /** 파일 올리기 (기본은 내 프로필 사진, 브랜드 로고는 uploadOrgLogo 를 넘긴다) */
  upload?: typeof uploadAvatar;
  shape?: 'circle' | 'square';
}

// 프로필 사진: 고르면 바로 올려서 저장한다 (아래 "기본 정보" 저장 버튼과 따로). 서버가 정사각형 webp 로 다시 만들어 EXIF 를 지운다.
export function AvatarUploader({
  name,
  avatarUrl,
  onSave,
  upload = uploadAvatar,
  shape = 'circle',
}: Props) {
  const t = useTranslations('editProfile.basic');
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(avatarUrl);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function change(file: File) {
    setMessage(null);
    startTransition(async () => {
      const uploaded = await upload(file);
      if ('error' in uploaded) {
        setMessage({ tone: 'error', text: t(`photoErrors.${uploaded.error}`) });
        return;
      }
      if ('preview' in uploaded) {
        // 미리보기 역할: 올리지 않고 이 화면에서만 미리 본다.
        setUrl(URL.createObjectURL(file));
        return;
      }
      const saved = await onSave(uploaded.path);
      if (!saved.ok) {
        setMessage({ tone: 'error', text: saved.message });
        return;
      }
      setUrl(saved.data.avatarUrl);
      setMessage({ tone: 'ok', text: t('photoSaved') });
      router.refresh();
    });
  }

  function remove() {
    setMessage(null);
    startTransition(async () => {
      const saved = await onSave(null);
      if (!saved.ok) {
        setMessage({ tone: 'error', text: saved.message });
        return;
      }
      setUrl(null);
      setMessage({ tone: 'ok', text: t('photoRemoved') });
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-4">
      <Avatar name={name} src={url} size="xl" shape={shape} />
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <label
            className={`inline-flex h-9 w-fit cursor-pointer items-center rounded-control border border-neutral-200 bg-neutral-0 px-3 text-sm font-medium text-neutral-900 transition-colors hover:border-neutral-300 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${isPending ? 'pointer-events-none opacity-60' : ''}`}
          >
            {isPending ? t('photoUploading') : t('photoChange')}
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={isPending}
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) change(file);
              }}
            />
          </label>
          {url && (
            <Button variant="ghost" size="sm" disabled={isPending} onClick={remove}>
              {t('photoRemove')}
            </Button>
          )}
        </div>
        <p className="text-xs text-neutral-500">{t('photoHint')}</p>
        {message && (
          <p
            role={message.tone === 'error' ? 'alert' : 'status'}
            className={`text-xs ${message.tone === 'error' ? 'text-danger' : 'text-success'}`}
          >
            {message.text}
          </p>
        )}
      </div>
    </div>
  );
}
