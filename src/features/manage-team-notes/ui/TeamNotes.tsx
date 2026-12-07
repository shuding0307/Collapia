'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import type { TeamNote } from '@/entities/applicant';
import { Button, ConfirmActionButton, Field, Textarea } from '@/shared/ui';

import { addTeamNote, deleteTeamNote } from '../api/teamNotes.action';
import { NOTE_MAX } from '../model/limits';

interface Props {
  applicationId: string;
  notes: TeamNote[];
  onAdded: (note: TeamNote) => void;
  onDeleted: (noteId: string) => void;
}

// 팀 메모: 같은 브랜드의 회사·매니저끼리만 보고 크리에이터에게는 절대 보이지 않는다. 메모마다 작성자와 시간이 남는다.
export function TeamNotes({ applicationId, notes, onAdded, onDeleted }: Props) {
  const t = useTranslations('applicants.notes');
  const locale = useLocale();
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await addTeamNote(applicationId, body);
      if (result.ok) {
        onAdded(result.data);
        setBody('');
        setError('');
      } else setError(result.fieldErrors?.body ?? result.message);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-neutral-600">{t('intro')}</p>
      {notes.length > 0 && (
        <ul className="flex flex-col gap-2">
          {notes.map((note) => (
            <li key={note.id} className="flex flex-col gap-1 rounded-control bg-neutral-50 p-3">
              <p className="text-sm whitespace-pre-wrap text-neutral-900">{note.body}</p>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-neutral-500">
                  {note.authorName} ·{' '}
                  {new Intl.DateTimeFormat(locale, {
                    month: 'numeric',
                    day: 'numeric',
                    timeZone: 'UTC',
                  }).format(new Date(`${note.at.slice(0, 10)}T00:00:00Z`))}{' '}
                  {note.at.slice(11, 16)}
                </p>
                {note.isMine !== false && (
                  <ConfirmActionButton
                    size="sm"
                    variant="ghost"
                    label={t('delete')}
                    title={t('deleteTitle')}
                    confirmLabel={t('delete')}
                    cancelLabel={t('close')}
                    onConfirm={() => deleteTeamNote(applicationId, note.id)}
                    onDone={() => onDeleted(note.id)}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <form noValidate onSubmit={submit} className="flex flex-col gap-2">
        <Field
          label={t('label')}
          htmlFor={`note-${applicationId}`}
          error={error}
          hint={t('count', { count: body.length, max: NOTE_MAX })}
        >
          <Textarea
            id={`note-${applicationId}`}
            rows={2}
            value={body}
            maxLength={NOTE_MAX}
            onChange={(event) => {
              setBody(event.target.value);
              setError('');
            }}
          />
        </Field>
        <Button type="submit" size="sm" disabled={isPending} className="self-end">
          {t('add')}
        </Button>
      </form>
    </div>
  );
}
