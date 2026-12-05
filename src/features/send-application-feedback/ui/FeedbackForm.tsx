'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import type { SentFeedback } from '@/entities/applicant';
import { Button, Field, Notice, Textarea } from '@/shared/ui';

import { sendApplicationFeedback } from '../api/sendApplicationFeedback.action';
import { FEEDBACK_MAX } from '../model/limits';

interface Props {
  applicationId: string;
  feedbacks: SentFeedback[];
  /** 지원 완료·검토 중일 때만 보낼 수 있다 */
  canSend: boolean;
  onSent: (feedback: SentFeedback) => void;
}

function formatDay(at: string, locale: string) {
  return new Intl.DateTimeFormat(locale, { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${at.slice(0, 10)}T00:00:00Z`),
  );
}

// 지원서·샘플에 대한 의견 (일방 전달): 보내면 끝이고 크리에이터는 답할 수 없다. 보낸 의견과 크리에이터가 읽은 날짜를 보여준다.
export function FeedbackForm({ applicationId, feedbacks, canSend, onSent }: Props) {
  const t = useTranslations('applicants.feedback');
  const locale = useLocale();
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await sendApplicationFeedback(applicationId, body);
      if (result.ok) {
        onSent(result.data);
        setBody('');
        setError('');
      } else setError(result.fieldErrors?.body ?? result.message);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-neutral-600">{t('intro')}</p>
      {feedbacks.length > 0 && (
        <ul className="flex flex-col gap-2">
          {feedbacks.map((feedback) => (
            <li key={feedback.id} className="flex flex-col gap-1 rounded-control bg-neutral-50 p-3">
              <p className="text-sm whitespace-pre-wrap text-neutral-900">{feedback.body}</p>
              <p className="text-xs text-neutral-500">
                {feedback.authorName} · {formatDay(feedback.at, locale)} ·{' '}
                {feedback.readAt
                  ? t('readOn', { date: formatDay(feedback.readAt, locale) })
                  : t('unread')}
              </p>
            </li>
          ))}
        </ul>
      )}
      {canSend ? (
        <form noValidate onSubmit={submit} className="flex flex-col gap-2">
          <Field
            label={t('label')}
            htmlFor={`feedback-${applicationId}`}
            error={error}
            hint={t('count', { count: body.length, max: FEEDBACK_MAX })}
          >
            <Textarea
              id={`feedback-${applicationId}`}
              rows={3}
              value={body}
              maxLength={FEEDBACK_MAX}
              placeholder={t('placeholder')}
              onChange={(event) => {
                setBody(event.target.value);
                setError('');
              }}
            />
          </Field>
          <Button type="submit" size="sm" disabled={isPending} className="self-end">
            {isPending ? t('sending') : t('send')}
          </Button>
        </form>
      ) : (
        <Notice>{t('closed')}</Notice>
      )}
    </div>
  );
}
