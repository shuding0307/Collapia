'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import {
  FEEDBACK_BODY_MAX,
  FEEDBACK_KINDS,
  FEEDBACK_SCREENSHOTS_MAX,
  type FeedbackKind,
} from '@/entities/feedback';
import { uploadFeedbackShot } from '@/shared/api/uploads/feedbackShot.client';
import { Button, Chip, Dialog, Field, FieldGroup, Notice, Textarea } from '@/shared/ui';

import { sendFeedback } from '../api/sendFeedback.action';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

// 의견 보내기 창: 종류, 내용(2,000자), 스크린샷(3장까지), 지금 보던 화면 주소와 브라우저 정보는 자동으로 붙는다.
// 페이지를 옮기지 않고 그 자리에서 열려서 보던 화면 주소가 그대로 함께 저장된다. 닫으면 입력을 지운다.
export function SendFeedbackDialog({ isOpen, onClose }: Props) {
  const t = useTranslations('sendFeedback');
  return (
    <Dialog isOpen={isOpen} onClose={onClose} title={t('title')} closeLabel={t('close')}>
      {isOpen && <FeedbackForm onClose={onClose} />}
    </Dialog>
  );
}

function FeedbackForm({ onClose }: { onClose: () => void }) {
  const t = useTranslations('sendFeedback');
  const [kind, setKind] = useState<FeedbackKind | ''>('');
  const [body, setBody] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [isDone, setIsDone] = useState(false);
  const [isPending, startTransition] = useTransition();
  // 열릴 때의 화면 주소와 브라우저 (폼이 열릴 때마다 새로 읽는다)
  const [context] = useState(() => ({
    pageUrl: window.location.pathname + window.location.search,
    browser: navigator.userAgent,
  }));

  function submit() {
    startTransition(async () => {
      // 스크린샷은 먼저 운영팀만 보는 비공개 버킷에 올린다. 미리보기 역할은 올리지 않는다.
      const screenshots: string[] = [];
      if (files.length <= FEEDBACK_SCREENSHOTS_MAX) {
        for (const file of files) {
          const uploaded = await uploadFeedbackShot(file);
          if ('error' in uploaded) {
            setErrors({ screenshots: t(`uploadErrors.${uploaded.error}`) });
            setMessage('');
            return;
          }
          if ('path' in uploaded) screenshots.push(uploaded.path);
        }
      }
      const result = await sendFeedback({
        kind,
        body,
        screenshots:
          files.length > FEEDBACK_SCREENSHOTS_MAX ? files.map((file) => file.name) : screenshots,
        ...context,
      });
      if (result.ok) setIsDone(true);
      else {
        setErrors(result.fieldErrors ?? {});
        setMessage(result.fieldErrors ? '' : result.message);
      }
    });
  }

  if (isDone) {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="text-sm font-medium text-neutral-900">
          {t('doneTitle')}
        </p>
        <p className="text-sm leading-relaxed text-neutral-600">{t('doneBody')}</p>
        <Button variant="primary" onClick={onClose}>
          {t('confirm')}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {message && <Notice tone="warning">{message}</Notice>}
      <FieldGroup legend={t('kind')}>
        <div className="flex flex-wrap gap-2">
          {FEEDBACK_KINDS.map((value) => (
            <Chip
              key={value}
              type="radio"
              name="feedback-kind"
              label={t(`kinds.${value}`)}
              checked={kind === value}
              onChange={() => {
                setKind(value);
                setErrors((current) => ({ ...current, kind: '' }));
              }}
            />
          ))}
        </div>
        {errors.kind && (
          <p role="alert" className="text-xs text-danger">
            {errors.kind}
          </p>
        )}
      </FieldGroup>
      <Field
        label={t('body')}
        htmlFor="feedback-body"
        error={errors.body}
        hint={t('bodyHint', { count: body.length, max: FEEDBACK_BODY_MAX })}
      >
        <Textarea
          id="feedback-body"
          rows={5}
          value={body}
          maxLength={FEEDBACK_BODY_MAX}
          placeholder={t('bodyPlaceholder')}
          onChange={(event) => {
            setBody(event.target.value);
            setErrors((current) => ({ ...current, body: '' }));
          }}
        />
      </Field>
      <Field
        label={t('screenshots')}
        htmlFor="feedback-files"
        error={errors.screenshots}
        hint={t('screenshotsHint', { max: FEEDBACK_SCREENSHOTS_MAX })}
      >
        <input
          id="feedback-files"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple
          className="text-sm text-neutral-600 file:mr-3 file:h-9 file:rounded-control file:border file:border-neutral-200 file:bg-neutral-0 file:px-3 file:text-sm file:text-neutral-900"
          onChange={(event) => {
            setFiles(Array.from(event.target.files ?? []));
            setErrors((current) => ({ ...current, screenshots: '' }));
          }}
        />
        {files.length > 0 && (
          <ul className="flex flex-col gap-1 text-xs text-neutral-600">
            {files.map((file) => (
              <li key={`${file.name}-${file.size}`}>{file.name}</li>
            ))}
          </ul>
        )}
      </Field>
      <p className="text-xs text-neutral-500">{t('autoInfo', { page: context.pageUrl })}</p>
      <p className="text-xs text-neutral-500">{t('privacy')}</p>
      <div className="flex justify-end gap-2">
        <Button onClick={onClose}>{t('cancel')}</Button>
        <Button variant="primary" disabled={isPending} onClick={submit}>
          {isPending ? t('sending') : t('submit')}
        </Button>
      </div>
    </div>
  );
}
