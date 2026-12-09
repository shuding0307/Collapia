'use client';

import { useEffect, useRef, useState } from 'react';

import { TURNSTILE_SITE_KEY } from '@/shared/config/turnstile';

declare global {
  interface Window {
    turnstile?: {
      render: (
        element: HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          'expired-callback': () => void;
          'error-callback': () => void;
        },
      ) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let scriptPromise: Promise<void> | null = null;

function loadScript() {
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error('turnstile script failed'));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

interface Props {
  onToken: (token: string | null) => void;
  /** 올리면 위젯을 다시 풀게 한다 (토큰은 한 번만 쓸 수 있다) */
  resetKey: number;
}

// Cloudflare Turnstile 위젯 (봇 차단). 풀면 onToken 에 토큰이 오고, 만료·오류면 null 이 온다.
export function Turnstile({ onToken, resetKey }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);

  useEffect(() => {
    onTokenRef.current = onToken;
  }, [onToken]);

  useEffect(() => {
    let isActive = true;
    loadScript()
      .then(() => {
        if (!isActive || !container.current || !window.turnstile || !TURNSTILE_SITE_KEY) return;
        widgetId.current = window.turnstile.render(container.current, {
          sitekey: TURNSTILE_SITE_KEY,
          callback: (token) => onTokenRef.current(token),
          'expired-callback': () => onTokenRef.current(null),
          'error-callback': () => onTokenRef.current(null),
        });
      })
      .catch(() => onTokenRef.current(null));
    return () => {
      isActive = false;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, []);

  useEffect(() => {
    if (resetKey > 0 && widgetId.current && window.turnstile) {
      window.turnstile.reset(widgetId.current);
    }
  }, [resetKey]);

  return <div ref={container} className="min-h-[65px]" />;
}

// 폼에서 쓰는 도우미: widget 을 폼 안에 그리고, 보낼 때 token 을 같이 넘기고, 보낸 뒤에는 reset() 으로 새 토큰을 받는다.
// 사이트 키가 없으면 isEnabled 가 false 이고 widget 은 null, token 은 undefined 다.
export function useTurnstile() {
  const [token, setToken] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const isEnabled = Boolean(TURNSTILE_SITE_KEY);
  return {
    isEnabled,
    token: token ?? undefined,
    widget: isEnabled ? <Turnstile onToken={setToken} resetKey={resetKey} /> : null,
    reset: () => {
      setToken(null);
      setResetKey((value) => value + 1);
    },
  };
}
