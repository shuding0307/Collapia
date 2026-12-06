'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Badge, Button, Card, Dialog, SectionHeading } from '@/shared/ui';

import { notifyPushStatusChanged, usePushStatus } from '../model/usePushStatus';

const STEPS = ['share', 'add', 'confirm', 'open'] as const;

// 푸시 알림 (새 메시지, 웹 푸시): 이 기기의 상태를 보여주고 켠다. iPhone 은 홈 화면에 추가해야 해서 추가 방법 시트를 함께 보여준다.
// 권한 요청은 반드시 버튼을 누른 순간에만 한다 (iOS 규칙).
// TODO(8단계): Service Worker 등록 + push_subscriptions 저장 + 보내기(`message.received`). 지금은 브라우저 알림 권한까지만 다룬다.
export function PushNotificationCard() {
  const t = useTranslations('notificationSettings.push');
  const status = usePushStatus();
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  async function enable() {
    await Notification.requestPermission();
    notifyPushStatusChanged();
  }

  return (
    <Card as="section" aria-labelledby="settings-push" className="flex flex-col gap-4 p-5 md:p-6">
      <SectionHeading
        title={<span id="settings-push">{t('title')}</span>}
        description={t('description')}
        action={
          status !== 'checking' && (
            <Badge tone={status === 'granted' ? 'success' : 'neutral'}>
              {t(`status.${status}`)}
            </Badge>
          )
        }
      />
      {status !== 'checking' && (
        <p className="text-sm leading-relaxed text-neutral-600">{t(`help.${status}`)}</p>
      )}
      {status === 'default' && (
        <Button variant="primary" className="self-start" onClick={enable}>
          {t('enable')}
        </Button>
      )}
      {status === 'needsHomeScreen' && (
        <Button className="self-start" onClick={() => setIsGuideOpen(true)}>
          {t('showGuide')}
        </Button>
      )}
      <Dialog
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        title={t('guide.title')}
        closeLabel={t('close')}
      >
        <p className="text-sm text-neutral-600">{t('guide.description')}</p>
        <ol className="flex flex-col gap-2 text-sm text-neutral-900">
          {STEPS.map((step, index) => (
            <li key={step} className="flex gap-3">
              <span
                aria-hidden
                className="flex size-6 shrink-0 items-center justify-center rounded-full border border-neutral-300 text-xs text-neutral-600"
              >
                {index + 1}
              </span>
              <span className="pt-0.5">{t(`guide.steps.${step}`)}</span>
            </li>
          ))}
        </ol>
        <p className="text-xs text-neutral-500">{t('guide.note')}</p>
        <Button variant="primary" onClick={() => setIsGuideOpen(false)}>
          {t('guide.later')}
        </Button>
      </Dialog>
    </Card>
  );
}
