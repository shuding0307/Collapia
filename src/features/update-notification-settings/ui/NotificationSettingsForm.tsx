'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import type {
  NotificationSettingKey,
  NotificationSettings,
} from '@/entities/notification-settings';
import { Badge, Card, Notice, SectionHeading, Switch } from '@/shared/ui';

import { updateNotificationSetting } from '../api/updateNotificationSetting.action';

interface Props {
  initial: NotificationSettings;
}

interface RowProps {
  id: string;
  title: string;
  description: string;
  control: React.ReactNode;
  note?: React.ReactNode;
}

function Row({ id, title, description, control, note }: RowProps) {
  return (
    <li className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
      <div className="flex min-w-0 flex-col gap-1">
        <p id={id} className="text-sm font-medium text-neutral-900">
          {title}
        </p>
        <p className="text-sm leading-relaxed text-neutral-600">{description}</p>
        {note}
      </div>
      {control}
    </li>
  );
}

// 알림·수신 동의 설정 (docs/architecture/NOTIFICATIONS.md 2-1장, MVP 범위). 동의 항목은 켜는 것이 동의, 끄는 것이 철회이고 바꾼 일시가 기록된다.
// 필수 서비스 알림(서비스 안)과 계정·보안 메일은 끌 수 없다.
export function NotificationSettingsForm({ initial }: Props) {
  const t = useTranslations('notificationSettings');
  const [values, setValues] = useState(initial);
  const [changed, setChanged] = useState<Partial<Record<NotificationSettingKey, string>>>({});
  const [message, setMessage] = useState('');
  const [, startTransition] = useTransition();

  function toggle(key: NotificationSettingKey, next: boolean) {
    setValues((current) => ({ ...current, [key]: next }));
    startTransition(async () => {
      const result = await updateNotificationSetting(key, next);
      if (result.ok) {
        setMessage('');
        if (result.data.isConsent) {
          setChanged((current) => ({ ...current, [key]: result.data.changedOn }));
        }
      } else {
        setValues((current) => ({ ...current, [key]: !next }));
        setMessage(result.message);
      }
    });
  }

  const consentNote = (key: NotificationSettingKey) =>
    changed[key] ? (
      <p role="status" className="text-xs text-success">
        {t('consentRecorded', { date: (changed[key] ?? '').replaceAll('-', '.') })}
      </p>
    ) : null;

  return (
    <div className="flex flex-col gap-6">
      {message && <Notice tone="warning">{message}</Notice>}

      <Card
        as="section"
        aria-labelledby="settings-email"
        className="flex flex-col gap-4 p-5 md:p-6"
      >
        <SectionHeading
          title={<span id="settings-email">{t('email.title')}</span>}
          description={t('email.description')}
        />
        <ul className="flex flex-col divide-y divide-neutral-200">
          <Row
            id="row-service"
            title={t('email.service.title')}
            description={t('email.service.description')}
            control={<Badge>{t('alwaysOn')}</Badge>}
          />
          <Row
            id="row-feedback"
            title={t('email.feedback.title')}
            description={t('email.feedback.description')}
            control={
              <Switch
                labelledBy="row-feedback"
                checked={values.brandFeedbackEmail}
                onChange={(next) => toggle('brandFeedbackEmail', next)}
              />
            }
          />
          <Row
            id="row-security"
            title={t('email.security.title')}
            description={t('email.security.description')}
            control={<Badge>{t('alwaysOn')}</Badge>}
          />
          <Row
            id="row-jobinfo"
            title={t('email.jobInfo.title')}
            description={t('email.jobInfo.description')}
            note={consentNote('jobInfoEmail')}
            control={
              <Switch
                labelledBy="row-jobinfo"
                checked={values.jobInfoEmail}
                onChange={(next) => toggle('jobInfoEmail', next)}
              />
            }
          />
        </ul>
        <p className="text-xs text-neutral-500">{t('email.noPromo')}</p>
      </Card>

      <Card
        as="section"
        aria-labelledby="settings-privacy"
        className="flex flex-col gap-4 p-5 md:p-6"
      >
        <SectionHeading title={<span id="settings-privacy">{t('privacy.title')}</span>} />
        <ul>
          <Row
            id="row-marketing"
            title={t('privacy.marketing.title')}
            description={t('privacy.marketing.description')}
            note={consentNote('marketingUse')}
            control={
              <Switch
                labelledBy="row-marketing"
                checked={values.marketingUse}
                onChange={(next) => toggle('marketingUse', next)}
              />
            }
          />
        </ul>
      </Card>
    </div>
  );
}
