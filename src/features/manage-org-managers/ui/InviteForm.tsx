'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { INVITE_VALID_DAYS, type InviteRoleTitle, type SentInvite } from '@/entities/org';
import { Button, Card, Field, Input, Notice, Select } from '@/shared/ui';

import { inviteManager } from '../api/manageManagers.action';

interface Props {
  orgId: string;
  onInvited: (invite: SentInvite) => void;
}

// 매니저 초대하기: 이메일 또는 COLLAPIA 아이디. 아직 가입하지 않았으면 가입 링크가 담긴 초대 메일이 간다.
export function InviteForm({ orgId, onInvited }: Props) {
  const t = useTranslations('orgManagers.invite');
  const [to, setTo] = useState('');
  const [roleTitle, setRoleTitle] = useState<InviteRoleTitle>('external_manager');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState('');
  const [isPending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await inviteManager(orgId, to, roleTitle);
      if (result.ok) {
        onInvited(result.data);
        setSent(result.data.to);
        setTo('');
        setError('');
        setMessage('');
      } else {
        setSent('');
        setError(result.fieldErrors?.to ?? '');
        setMessage(result.fieldErrors?.to ? '' : result.message);
      }
    });
  }

  return (
    <Card as="section" className="flex flex-col gap-4">
      <h2 className="text-base font-semibold text-neutral-900">{t('title')}</h2>
      <form noValidate onSubmit={submit} className="flex flex-col gap-3">
        {message && <Notice tone="warning">{message}</Notice>}
        <Field label={t('role.label')} htmlFor="invite-role">
          <Select
            id="invite-role"
            value={roleTitle}
            onChange={(event) => {
              setRoleTitle(event.target.value as InviteRoleTitle);
              setError('');
            }}
          >
            <option value="external_manager">{t('role.externalManager')}</option>
            <option value="employee">{t('role.employee')}</option>
          </Select>
        </Field>
        <p className="text-sm text-neutral-600">{t(`role.${roleTitle}Note`)}</p>
        <Field label={t('label')} htmlFor="invite-to" error={error}>
          <div className="flex gap-2">
            <Input
              id="invite-to"
              value={to}
              placeholder="name@agency.kr"
              autoComplete="off"
              aria-invalid={error ? true : undefined}
              onChange={(event) => {
                setTo(event.target.value);
                setError('');
                setSent('');
              }}
            />
            <Button type="submit" variant="primary" disabled={isPending}>
              {isPending ? t('sending') : t('submit')}
            </Button>
          </div>
        </Field>
        {sent && (
          <p role="status" className="text-sm text-success">
            {t('sent', { to: sent })}
          </p>
        )}
        <p className="text-sm text-neutral-600">{t('note', { days: INVITE_VALID_DAYS })}</p>
      </form>
    </Card>
  );
}
