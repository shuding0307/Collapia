'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import type { CreatorContactState } from '@/entities/creator';
import { Link } from '@/shared/i18n';
import { Button, buttonStyles, Card, Field, Notice, Select, Textarea } from '@/shared/ui';

import { sendChatRequest } from '../api/contactCreator.action';
import { CONTACT_MESSAGE_MAX } from '../model/limits';

export interface JobOption {
  id: string;
  title: string;
}

interface Props {
  handle: string;
  jobs: JobOption[];
  initialState: CreatorContactState;
}

// 06-1 채팅 걸기: 관련 공고(선택) + 첫 메시지 1개. 크리에이터가 수락하면 채팅방이 열리고, 14일 동안 답이 없으면 닫힌다.
export function ChatRequestForm({ handle, jobs, initialState }: Props) {
  const t = useTranslations('creatorPublic.chat');
  const [state, setState] = useState(initialState);
  const [jobId, setJobId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isPending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await sendChatRequest(handle, jobId || null, message);
      if (result.ok) {
        setState(result.data.state);
        setError('');
        setNotice('');
      } else {
        setError(result.fieldErrors?.message ?? '');
        setNotice(result.fieldErrors ? '' : result.message);
      }
    });
  }

  return (
    <Card as="section" aria-labelledby="chat-request-title" className="flex flex-col gap-4 p-5">
      <h2 id="chat-request-title" className="text-lg font-semibold text-neutral-900">
        {t('title')}
      </h2>
      {state === 'room' && (
        <>
          <p className="text-sm text-neutral-600">{t('roomBody')}</p>
          <Link
            href="/messages"
            className={buttonStyles({ variant: 'primary', isFullWidth: true })}
          >
            {t('openRoom')}
          </Link>
        </>
      )}
      {state === 'requested' && <Notice>{t('requestedBody')}</Notice>}
      {state === 'none' && (
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          {notice && <Notice tone="warning">{notice}</Notice>}
          <Field label={t('job')} htmlFor="chat-job">
            <Select id="chat-job" value={jobId} onChange={(event) => setJobId(event.target.value)}>
              <option value="">{t('noJob')}</option>
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label={t('message')}
            htmlFor="chat-message"
            error={error}
            hint={t('messageCount', { count: message.length, max: CONTACT_MESSAGE_MAX })}
          >
            <Textarea
              id="chat-message"
              rows={4}
              value={message}
              maxLength={CONTACT_MESSAGE_MAX}
              placeholder={t('messagePlaceholder')}
              onChange={(event) => {
                setMessage(event.target.value);
                setError('');
              }}
            />
          </Field>
          <Button type="submit" variant="primary" isFullWidth disabled={isPending}>
            {isPending ? t('sending') : t('submit')}
          </Button>
          <p className="text-xs leading-relaxed text-neutral-500">{t('note')}</p>
        </form>
      )}
    </Card>
  );
}
