'use client';

// 요소가 화면에 들어오면 data-reveal 을 hidden → shown 으로 바꾼다 (모양은 globals.css).
// 서버 HTML 에는 속성이 없어서 JS 가 꺼져 있어도 내용이 보인다. 처음부터 화면 안에 있거나 이미 지나친 요소는 숨기지 않는다.
function observeReveal(element: HTMLElement | null) {
  if (!element || element.dataset.reveal === 'shown') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (element.getBoundingClientRect().top < window.innerHeight) return;

  element.dataset.reveal = 'hidden';
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      element.dataset.reveal = 'shown';
      observer.disconnect();
    },
    // 위쪽 여백을 크게 잡아, 빠르게 지나쳐 화면 위로 넘어간 요소도 들어온 것으로 본다
    { threshold: 0.15, rootMargin: '100000px 0px 0px 0px' },
  );
  observer.observe(element);
  return () => observer.disconnect();
}

interface Props {
  as?: 'div' | 'li';
  /** 같은 묶음에서 몇 번째인지. 순서대로 90ms 씩 늦게 나타난다 */
  index?: number;
  className?: string;
  children: React.ReactNode;
}

// 스크롤로 화면에 들어올 때 한 번만 부드럽게 나타나는 틀. 동작 줄이기 설정이면 바로 보인다.
export function Reveal({ as: Tag = 'div', index = 0, className, children }: Props) {
  return (
    <Tag ref={observeReveal} className={className} style={{ transitionDelay: `${index * 90}ms` }}>
      {children}
    </Tag>
  );
}
