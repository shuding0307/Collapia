'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { Badge, Button, Card, Dialog, SectionHeading } from '@/shared/ui';

import {
  isDeviceSubscribed,
  isPushConfigured,
  subscribeDevice,
  unsubscribeDevice,
} from '../model/pushClient';
import { notifyPushStatusChanged, usePushStatus } from '../model/usePushStatus';

const STEPS = ['share', 'add', 'confirm', 'open'] as const;

// 푸시 알림 (새 메시지, 웹 푸시): 이 기기의 상태를 보여주고 켠다. iPhone 은 홈 화면에 추가해야 해서 추가 방법 시트를 함께 보여준다.
// 권한 요청은 반드시 버튼을 누른 순간에만 한다 (iOS 규칙).
// 켜면 Service Worker(/sw.js)를 등록하고 이 기기의 구독을 push_subscriptions 에 저장한다. 보내는 쪽은 send-message 의 pushNewMessage.
export function PushNotificationCard() {
  const t = useTranslations('notificationSettings.push');
  const status = usePushStatus();
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  // 이 기기가 푸시를 받도록 구독돼 있는지 (알림 허용과는 따로다: 허용해도 구독을 만들기 전이거나 끊었을 수 있다)
  const [isSubscribed, setIsSubscribed] = useState<boolean | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (status !== 'granted') return;
    let isActive = true;
    isDeviceSubscribed().then((value) => {
      if (isActive) setIsSubscribed(value);
    });
    return () => {
      isActive = false;
    };
  }, [status]);

  async function enable() {
    setError('');
    setIsWorking(true);
    try {
      // 권한 요청은 버튼을 누른 이 순간에만 한다 (iOS 규칙)
      if (Notification.permission !== 'granted') await Notification.requestPermission();
      notifyPushStatusChanged();
      if (Notification.permission === 'granted') {
        const isOk = await subscribeDevice();
        setIsSubscribed(isOk);
        if (!isOk) setError(t('failed'));
      }
    } catch {
      setError(t('failed'));
    } finally {
      setIsWorking(false);
    }
  }

  async function disable() {
    setError('');
    setIsWorking(true);
    try {
      await unsubscribeDevice();
      setIsSubscribed(false);
    } catch {
      setError(t('failed'));
    } finally {
      setIsWorking(false);
    }
  }

  return (
    <Card as="section" aria-labelledby="settings-push" className="flex flex-col gap-4 p-5 md:p-6">
      <SectionHeading
        title={<span id="settings-push">{t('title')}</span>}
        description={t('description')}
        action={
          status !== 'checking' && (
            <Badge tone={status === 'granted' && isSubscribed ? 'success' : 'neutral'}>
              {t(`status.${status === 'granted' && isSubscribed === false ? 'default' : status}`)}
            </Badge>
          )
        }
      />
      {status !== 'checking' && (
        <p className="text-sm leading-relaxed text-neutral-600">
          {!isPushConfigured && status !== 'unsupported' && status !== 'needsHomeScreen'
            ? t('unconfigured')
            : t(`help.${status === 'granted' && isSubscribed === false ? 'default' : status}`)}
        </p>
      )}
      {isPushConfigured &&
        (status === 'default' || (status === 'granted' && isSubscribed === false)) && (
          <Button variant="primary" className="self-start" disabled={isWorking} onClick={enable}>
            {isWorking ? t('enabling') : t('enable')}
          </Button>
        )}
      {isPushConfigured && status === 'granted' && isSubscribed === true && (
        <Button className="self-start" disabled={isWorking} onClick={disable}>
          {t('disable')}
        </Button>
      )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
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
