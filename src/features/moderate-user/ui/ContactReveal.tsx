'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { CONTACT_REASON_MAX } from '@/entities/admin';
import { Button, Dialog, Field, Textarea } from '@/shared/ui';

import { revealUserContact } from '../api/moderateUser.action';

interface Props {
  userId: string;
  emailMasked: string;
}

// 연락처는 기본으로 가려 두고, "보기"를 누르고 사유를 남겨야 열린다 (열람 기록이 남는다).
// 부모는 회원마다 key 를 달아 열린 연락처를 새로 시작한다.
export function ContactReveal({ userId, emailMasked }: Props) {
  const t = useTranslations('adminUsers.contact');
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [contact, setContact] = useState<{ email: string; phone: string | null } | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit() {
    startTransition(async () => {
      const result = await revealUserContact(userId, reason);
      if (result.ok) {
        setContact(result.data);
        setIsOpen(false);
        setError('');
      } else {
        setError(result.fieldErrors?.reason ?? result.message);
      }
    });
  }

  return (
    <>
      <div className="flex flex-col items-end gap-1">
        <span className="font-medium text-neutral-900">{contact?.email ?? emailMasked}</span>
        {contact?.phone && <span className="font-medium text-neutral-900">{contact.phone}</span>}
        {contact ? (
          <span className="text-xs text-neutral-500">{t('logged')}</span>
        ) : (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="text-xs text-neutral-900 underline underline-offset-4"
          >
            {t('show')}
          </button>
        )}
      </div>
      <Dialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={t('title')}
        closeLabel={t('close')}
      >
        <p className="text-sm text-neutral-600">{t('description')}</p>
        <Field
          label={t('reasonLabel')}
          htmlFor="contact-reason"
          error={error}
          hint={t('reasonHint', { count: reason.length, max: CONTACT_REASON_MAX })}
        >
          <Textarea
            id="contact-reason"
            rows={3}
            value={reason}
            maxLength={CONTACT_REASON_MAX}
            placeholder={t('reasonPlaceholder')}
            onChange={(event) => {
              setReason(event.target.value);
              setError('');
            }}
          />
        </Field>
        <div className="flex justify-end gap-2">
          <Button onClick={() => setIsOpen(false)}>{t('cancel')}</Button>
          <Button variant="primary" disabled={isPending} onClick={submit}>
            {t('confirm')}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
