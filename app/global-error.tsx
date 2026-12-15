'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';

// 화면 전체가 깨졌을 때의 마지막 안내. 언어 설정과 문구 모듈이 실패했을 수 있어서 messages 를 쓰지 않고 두 언어를 같이 적는다.
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="ko">
      <body style={{ fontFamily: 'sans-serif', padding: '4rem 1.5rem', textAlign: 'center' }}>
        <h1 style={{ fontSize: '1.25rem' }}>문제가 생겼어요. 잠시 후 다시 시도해 주세요.</h1>
        <p style={{ color: '#525252' }}>Something went wrong. Please try again in a moment.</p>
        {/* 깨진 상태에서는 Link 대신 전체 새로고침으로 돌아간다 */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" style={{ color: '#171717' }}>
          COLLAPIA
        </a>
      </body>
    </html>
  );
}
