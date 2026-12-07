'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import type { ApplicationStatus } from '@/entities/chat';
import { Button, Field, Notice, Select, Textarea } from '@/shared/ui';

import { changeApplicationStatus, type StatusChange } from '../api/changeApplicationStatus.action';
import {
  REJECTION_NOTE_MAX,
  REJECTION_REASONS,
  STATUS_TRANSITIONS,
  type RejectionReason,
} from '../model/transitions';

interface Props {
  applicationId: string;
  creatorName: string;
  current: ApplicationStatus;
  /** 처음부터 골라 둘 상태 (카드의 "불합격" 버튼에서 열었을 때) */
  initialNext?: ApplicationStatus;
  /** 고를 수 없는 상태 (선정 인원이 다 찼을 때의 "선정") */
  excluded?: ApplicationStatus[];
  /** 브랜드 신원정보가 등록돼 있는지 (선정에 필요) */
  identityRegistered: boolean;
  /** "선정"을 확정하기 전의 관문: 신원정보가 없으면 입력 창을 띄우고, 저장되면 proceed 를 부른다 */
  requestSelect: (proceed: () => void) => void;
  onChanged: (status: ApplicationStatus, change: StatusChange) => void;
  onCancel: () => void;
}

// 상태 바꾸기: 지금보다 앞 단계 중에서 고른다. 불합격이면 사유(선택)를 남길 수 있고, 바꾸면 크리에이터의 내 지원 현황과 대화에 바로 반영된다.
export function StatusChangeForm({
  applicationId,
  creatorName,
  current,
  initialNext,
  excluded = [],
  identityRegistered,
  requestSelect,
  onChanged,
  onCancel,
}: Props) {
  const t = useTranslations('chat.status');
  const tStatus = useTranslations('application.status');
  const options = (STATUS_TRANSITIONS[current] ?? []).filter(
    (status) => !excluded.includes(status),
  );
  const [next, setNext] = useState<ApplicationStatus | ''>(initialNext ?? '');
  const [reason, setReason] = useState<RejectionReason | ''>('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [isPending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (next === '') return;
    if (next === 'selected') requestSelect(() => run(next, true));
    else run(next, identityRegistered);
  }

  function run(target: ApplicationStatus, registered: boolean) {
    startTransition(async () => {
      const result = await changeApplicationStatus(
        applicationId,
        current,
        target,
        target === 'rejected' && reason ? { code: reason, note } : null,
        registered,
      );
      if (result.ok) onChanged(result.data.status, result.data);
      else {
        setErrors(result.fieldErrors ?? {});
        setMessage(result.fieldErrors?.identity ?? (result.fieldErrors ? '' : result.message));
      }
    });
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-3 rounded-control bg-neutral-50 p-3"
    >
      <p className="text-sm font-medium text-neutral-900">{t('title', { name: creatorName })}</p>
      <p className="text-xs text-neutral-600">{t('hint')}</p>
      {message && <Notice tone="warning">{message}</Notice>}
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">{t('legend')}</legend>
        {options.map((status) => (
          <label
            key={status}
            className="flex cursor-pointer items-center gap-2 rounded-control border border-neutral-200 bg-neutral-0 px-3 py-2.5 text-sm text-neutral-900 has-[:checked]:border-neutral-900"
          >
            <input
              type="radio"
              name={`status-${applicationId}`}
              value={status}
              checked={next === status}
              onChange={() => setNext(status)}
              className="size-4 accent-accent"
            />
            {tStatus(status)}
          </label>
        ))}
      </fieldset>
      {next === 'rejected' && (
        <>
          <Field
            label={t('reason.label')}
            htmlFor={`reason-${applicationId}`}
            error={errors.reason}
          >
            <Select
              id={`reason-${applicationId}`}
              value={reason}
              onChange={(event) => setReason(event.target.value as RejectionReason | '')}
            >
              <option value="">{t('reason.none')}</option>
              {REJECTION_REASONS.map((code) => (
                <option key={code} value={code}>
                  {t(`reason.${code}`)}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label={t('note.label')}
            htmlFor={`note-${applicationId}`}
            error={errors.note}
            hint={t('note.count', { count: note.length, max: REJECTION_NOTE_MAX })}
          >
            <Textarea
              id={`note-${applicationId}`}
              rows={2}
              value={note}
              maxLength={REJECTION_NOTE_MAX}
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
          <p className="text-xs text-neutral-600">{t('rejectedNotice')}</p>
        </>
      )}
      <div className="flex gap-2">
        <Button size="sm" className="flex-1" onClick={onCancel}>
          {t('cancel')}
        </Button>
        <Button
          type="submit"
          size="sm"
          variant="primary"
          className="flex-[2]"
          disabled={next === '' || isPending}
        >
          {isPending ? t('changing') : t('submit')}
        </Button>
      </div>
    </form>
  );
}
