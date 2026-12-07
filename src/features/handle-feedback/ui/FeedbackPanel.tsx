'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import {
  FEEDBACK_NOTE_MAX,
  FEEDBACK_REPLY_MAX,
  FEEDBACK_STATUSES,
  type AdminFeedback,
  type FeedbackStatus,
} from '@/entities/admin';
import { Button, Field, Notice, Select, Textarea } from '@/shared/ui';

import {
  updateFeedback,
  type FeedbackUpdate,
  type FeedbackUpdateResult,
} from '../api/handleFeedback.action';

interface Props {
  feedback: AdminFeedback;
  onUpdated: (result: FeedbackUpdateResult) => void;
}

// 의견 처리: 상태 바꾸기 / 내부 메모(팀끼리만) / 답변 쓰기(보낸 사람에게 서비스 안 알림).
// 부모는 의견마다 key 를 달아 입력 상태를 새로 시작한다.
export function FeedbackPanel({ feedback, onUpdated }: Props) {
  const t = useTranslations('adminFeedback.panel');
  const [note, setNote] = useState(feedback.internalNote);
  const [reply, setReply] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [savedNote, setSavedNote] = useState(false);
  const [isPending, startTransition] = useTransition();

  function run(update: FeedbackUpdate, after?: () => void) {
    startTransition(async () => {
      const result = await updateFeedback(feedback.id, update);
      if (result.ok) {
        setErrors({});
        setNotice('');
        after?.();
        onUpdated(result.data);
      } else {
        setErrors(result.fieldErrors ?? {});
        setNotice(result.fieldErrors ? '' : result.message);
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {notice && <Notice tone="warning">{notice}</Notice>}

      <Field label={t('statusLabel')} htmlFor="feedback-status">
        <Select
          id="feedback-status"
          value={feedback.status}
          disabled={isPending}
          onChange={(event) =>
            run({ kind: 'status', status: event.target.value as FeedbackStatus })
          }
        >
          {FEEDBACK_STATUSES.map((status) => (
            <option key={status} value={status}>
              {t(`statuses.${status}`)}
            </option>
          ))}
        </Select>
      </Field>

      <section aria-labelledby="feedback-replies" className="flex flex-col gap-3">
        <h3 id="feedback-replies" className="text-sm font-medium text-neutral-900">
          {t('repliesTitle')}
        </h3>
        {feedback.replies.length > 0 && (
          <ul className="flex flex-col gap-2">
            {feedback.replies.map((item) => (
              <li key={item.id} className="rounded-control border border-neutral-200 p-3 text-sm">
                <p className="text-neutral-900">{item.text}</p>
                <p className="pt-1 text-xs text-neutral-500">{item.at.replaceAll('-', '.')}</p>
              </li>
            ))}
          </ul>
        )}
        <Field
          label={t('replyLabel')}
          htmlFor="feedback-reply"
          error={errors.reply}
          hint={t('replyHint', { count: reply.length, max: FEEDBACK_REPLY_MAX })}
        >
          <Textarea
            id="feedback-reply"
            rows={3}
            value={reply}
            maxLength={FEEDBACK_REPLY_MAX}
            placeholder={t('replyPlaceholder')}
            onChange={(event) => {
              setReply(event.target.value);
              setErrors({});
            }}
          />
        </Field>
        <Button
          variant="primary"
          className="w-fit"
          disabled={isPending}
          onClick={() => run({ kind: 'reply', message: reply }, () => setReply(''))}
        >
          {t('sendReply')}
        </Button>
      </section>

      <section aria-labelledby="feedback-note" className="flex flex-col gap-3">
        <h3 id="feedback-note" className="text-sm font-medium text-neutral-900">
          {t('noteTitle')}
        </h3>
        <Field
          label={t('noteLabel')}
          htmlFor="feedback-note-input"
          error={errors.note}
          hint={t('noteHint', { count: note.length, max: FEEDBACK_NOTE_MAX })}
        >
          <Textarea
            id="feedback-note-input"
            rows={3}
            value={note}
            maxLength={FEEDBACK_NOTE_MAX}
            onChange={(event) => {
              setNote(event.target.value);
              setSavedNote(false);
              setErrors({});
            }}
          />
        </Field>
        <div className="flex items-center gap-3">
          <Button
            disabled={isPending}
            onClick={() => run({ kind: 'note', note }, () => setSavedNote(true))}
          >
            {t('saveNote')}
          </Button>
          {savedNote && (
            <span role="status" className="text-sm text-success">
              {t('noteSaved')}
            </span>
          )}
        </div>
      </section>
    </div>
  );
}
