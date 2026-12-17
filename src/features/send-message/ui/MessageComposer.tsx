'use client';

import { Paperclip, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState, useTransition } from 'react';

import {
  CHAT_ATTACHMENT_MAX_BYTES,
  CHAT_ATTACHMENT_MAX_COUNT,
  CHAT_ATTACHMENT_TYPES,
  MESSAGE_MAX,
  type ChatAttachment,
  type UserMessage,
} from '@/entities/chat';
import type { ImageUploadError } from '@/shared/api/uploads/image.client';
import { uploadChatAttachment } from '@/shared/api/uploads/chatAttachment.client';
import { isUuid } from '@/shared/lib';
import { Button, Textarea } from '@/shared/ui';

import { sendMessage } from '../api/sendMessage.action';

// 고른 파일: 올리기 전에는 파일을, 올린 뒤에는 경로를 가진다 (다시 보낼 때 같은 파일을 또 올리지 않는다)
type PickedFile = ChatAttachment & { file?: File };

interface Props {
  conversationId: string;
  /** 보낼 수 없는 이유 (차단·수락 전). 있으면 입력칸이 잠긴다 */
  lockedReason?: string;
  onSent: (message: UserMessage) => void;
}

// 메시지 입력: 글, 파일 첨부(이미지·PDF), 보내기. Enter 로 보내고 Shift+Enter 로 줄을 바꾼다. 영상은 구글 드라이브 링크로 보낸다.
// 실제 방은 보낼 때 아직 안 올린 파일을 먼저 비공개 버킷에 올리고 경로를 넘긴다. 목업 방은 올리지 않는다.
export function MessageComposer({ conversationId, lockedReason, onSent }: Props) {
  const t = useTranslations('chat.composer');
  const tErrors = useTranslations('chat.errors');
  const [body, setBody] = useState('');
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [isPending, startTransition] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const isLocked = Boolean(lockedReason);

  function send() {
    if (isPending || isLocked) return;
    startTransition(async () => {
      let picked = files;
      if (
        isUuid(conversationId) &&
        picked.length > 0 &&
        picked.length <= CHAT_ATTACHMENT_MAX_COUNT
      ) {
        const uploaded: PickedFile[] = [];
        for (const item of picked) {
          const result =
            item.path || !item.file ? null : await uploadChatAttachment(item.file, conversationId);
          if (result && 'error' in result) {
            setFiles(uploaded.concat(picked.slice(uploaded.length)));
            setErrors({ attachments: uploadErrorMessage(result.error) });
            setMessage('');
            return;
          }
          uploaded.push(result && 'path' in result ? { ...item, path: result.path } : item);
        }
        picked = uploaded;
        setFiles(uploaded);
      }
      const attachments = picked.map(({ name, size, type, path }) => ({ name, size, type, path }));
      const result = await sendMessage(conversationId, body, attachments);
      if (result.ok) {
        onSent(result.data);
        setBody('');
        setFiles([]);
        setErrors({});
        setMessage('');
      } else {
        setErrors(result.fieldErrors ?? {});
        setMessage(result.fieldErrors ? '' : result.message);
      }
    });
  }

  function uploadErrorMessage(error: ImageUploadError) {
    if (error === 'INVALID_TYPE') return tErrors('fileType');
    if (error === 'TOO_LARGE') {
      return tErrors('fileTooLarge', { mb: CHAT_ATTACHMENT_MAX_BYTES / 1024 / 1024 });
    }
    if (error === 'INVALID_IMAGE') return tErrors('fileInvalid');
    return tErrors('fileUploadFailed');
  }

  const error = errors.body ?? errors.attachments ?? message;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
      className="flex flex-col gap-2 border-t border-neutral-200 p-3"
    >
      {files.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              className="inline-flex items-center gap-1.5 rounded-control border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs text-neutral-900"
            >
              {file.name}
              <button
                type="button"
                aria-label={t('removeFile', { name: file.name })}
                className="text-neutral-500 hover:text-neutral-900"
                onClick={() => setFiles((current) => current.filter((_, i) => i !== index))}
              >
                <X aria-hidden size={12} strokeWidth={1.5} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      {lockedReason && <p className="text-sm text-neutral-600">{lockedReason}</p>}
      <div className="flex items-end gap-2">
        <input
          ref={fileInput}
          type="file"
          multiple
          hidden
          accept={CHAT_ATTACHMENT_TYPES.join(',')}
          onChange={(event) => {
            const picked = Array.from(event.target.files ?? []).map((file) => ({
              name: file.name,
              size: file.size,
              type: file.type,
              file,
            }));
            setFiles((current) => [...current, ...picked]);
            setErrors({});
            event.target.value = '';
          }}
        />
        <Button
          aria-label={t('attach')}
          title={t('attachHint')}
          disabled={isLocked}
          onClick={() => fileInput.current?.click()}
          className="px-3"
        >
          <Paperclip aria-hidden size={18} strokeWidth={1.5} />
        </Button>
        <Textarea
          aria-label={t('label')}
          rows={1}
          value={body}
          disabled={isLocked}
          maxLength={MESSAGE_MAX}
          placeholder={t('placeholder')}
          className="max-h-32 min-h-11 resize-none"
          onChange={(event) => {
            setBody(event.target.value);
            setErrors({});
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              send();
            }
          }}
        />
        <Button type="submit" variant="primary" disabled={isLocked || isPending}>
          {t('send')}
        </Button>
      </div>
    </form>
  );
}
