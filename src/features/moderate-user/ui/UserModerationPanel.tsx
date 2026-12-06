'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import {
  needsSuspensionReview,
  SUSPENSION_DURATIONS,
  USER_ACTION_MESSAGE_MAX,
  type AdminUser,
  type SuspensionDuration,
} from '@/entities/admin';
import { Button, ConfirmDialog, Field, Notice, Select, Textarea } from '@/shared/ui';

import {
  moderateUser,
  type UserModerationInput,
  type UserModerationResult,
} from '../api/moderateUser.action';

interface Props {
  user: AdminUser;
  onModerated: (result: UserModerationResult) => void;
}

type Pending = 'suspend' | 'revokeVerification' | null;

// 회원 처리: 경고 / 이용 정지(기간 선택) / 정지 해제 / 인증 취소. 사유는 회원에게 알림으로 그대로 간다.
// 정지·인증 취소는 한 번 더 묻는다. 부모는 회원마다 key 를 달아 상태를 새로 시작한다.
export function UserModerationPanel({ user, onModerated }: Props) {
  const t = useTranslations('adminUsers.review');
  const [message, setMessage] = useState('');
  const [duration, setDuration] = useState<SuspensionDuration>('7');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [confirming, setConfirming] = useState<Pending>(null);
  const [isPending, startTransition] = useTransition();

  const isVerified = user.verification.state === 'verified';

  function run(input: UserModerationInput) {
    startTransition(async () => {
      const result = await moderateUser(
        user.id,
        { status: user.status, warningCount: user.warningCount, isVerified },
        input,
      );
      setConfirming(null);
      if (result.ok) {
        setErrors({});
        setNotice('');
        setMessage('');
        onModerated(result.data);
      } else {
        setErrors(result.fieldErrors ?? {});
        setNotice(result.fieldErrors ? '' : result.message);
      }
    });
  }

  function askConfirm(next: Exclude<Pending, null>) {
    if (message.trim() === '') {
      setErrors({ message: t('errors.messageRequired') });
      return;
    }
    setConfirming(next);
  }

  return (
    <div className="flex flex-col gap-4">
      {notice && <Notice tone="warning">{notice}</Notice>}
      {needsSuspensionReview(user) && (
        <Notice tone="warning">{t('suspensionReview', { count: user.warningCount })}</Notice>
      )}

      {user.status === 'suspended' ? (
        <>
          <Notice>
            {user.suspendedUntil
              ? t('suspendedUntil', { date: user.suspendedUntil.replaceAll('-', '.') })
              : t('suspendedIndefinitely')}
          </Notice>
          <Button variant="primary" disabled={isPending} onClick={() => run({ kind: 'unsuspend' })}>
            {t('unsuspend')}
          </Button>
        </>
      ) : (
        <>
          <Field
            label={t('messageLabel')}
            htmlFor="user-message"
            error={errors.message}
            hint={t('messageHint', { count: message.length, max: USER_ACTION_MESSAGE_MAX })}
          >
            <Textarea
              id="user-message"
              rows={3}
              value={message}
              maxLength={USER_ACTION_MESSAGE_MAX}
              placeholder={t('messagePlaceholder')}
              onChange={(event) => {
                setMessage(event.target.value);
                setErrors({});
              }}
            />
          </Field>
          <Field label={t('durationLabel')} htmlFor="user-duration">
            <Select
              id="user-duration"
              value={duration}
              onChange={(event) => setDuration(event.target.value as SuspensionDuration)}
            >
              {SUSPENSION_DURATIONS.map((value) => (
                <option key={value} value={value}>
                  {t(`durations.${value}`)}
                </option>
              ))}
            </Select>
          </Field>
          <div className={isVerified ? 'grid grid-cols-3 gap-2' : 'grid grid-cols-2 gap-2'}>
            <Button disabled={isPending} onClick={() => run({ kind: 'warn', message })}>
              {t('warn')}
            </Button>
            {isVerified && (
              <Button disabled={isPending} onClick={() => askConfirm('revokeVerification')}>
                {t('revokeVerification')}
              </Button>
            )}
            <Button variant="primary" disabled={isPending} onClick={() => askConfirm('suspend')}>
              {t('suspend')}
            </Button>
          </div>
        </>
      )}

      <ConfirmDialog
        isOpen={confirming === 'suspend'}
        onClose={() => setConfirming(null)}
        title={t('suspendConfirm.title', { name: user.name })}
        description={t('suspendConfirm.description')}
        confirmLabel={t('suspendConfirm.confirm')}
        cancelLabel={t('confirmCancel')}
        isPending={isPending}
        onConfirm={() => run({ kind: 'suspend', message, duration })}
      />
      <ConfirmDialog
        isOpen={confirming === 'revokeVerification'}
        onClose={() => setConfirming(null)}
        title={t('revokeConfirm.title')}
        description={t('revokeConfirm.description')}
        confirmLabel={t('revokeConfirm.confirm')}
        cancelLabel={t('confirmCancel')}
        isPending={isPending}
        onConfirm={() => run({ kind: 'revokeVerification', message })}
      />
    </div>
  );
}
