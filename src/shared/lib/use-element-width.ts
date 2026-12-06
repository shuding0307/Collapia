'use client';

import { useCallback, useState } from 'react';

// 요소의 가로 폭을 따라가는 훅 (SVG 차트가 글자 크기를 그대로 둔 채 폭에 맞추려고 쓴다). 처음 측정 전에는 0.
export function useElementWidth<T extends HTMLElement>() {
  const [width, setWidth] = useState(0);
  const ref = useCallback((node: T | null) => {
    if (!node) return;
    setWidth(node.getBoundingClientRect().width);
    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width;
      if (next !== undefined) setWidth(next);
    });
    observer.observe(node);
  }, []);
  return [ref, width] as const;
}
