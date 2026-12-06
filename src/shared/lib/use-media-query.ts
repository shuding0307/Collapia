'use client';

import { useSyncExternalStore } from 'react';

// 화면 폭에 따라 다른 UI 를 그릴 때 쓴다. 서버·첫 렌더는 false(모바일 기준)로 시작한다.
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
