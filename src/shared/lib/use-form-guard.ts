'use client';

import { useEffect, useRef, useState } from 'react';

// 공개 폼의 봇 거르기 값: 폼을 화면에 띄운 시각과 함정 입력칸 값. 보낼 때 getGuard() 로 같이 넘긴다.
// 정적 페이지라 서버가 그린 시각은 빌드 시각이 되므로, 브라우저에서 화면에 붙은 시각을 쓴다.
export function useFormGuard() {
  const startedAt = useRef<number | null>(null);
  const [honeypot, setHoneypot] = useState('');

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  function getGuard() {
    return { startedAt: startedAt.current ?? Date.now(), honeypot };
  }

  return { honeypot, setHoneypot, getGuard };
}
