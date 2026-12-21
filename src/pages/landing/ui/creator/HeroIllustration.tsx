import { Play } from 'lucide-react';

// 히어로 오른쪽 그림 (영상을 올린 휴대폰 한 대). 정보가 없어 화면 낭독기에서는 숨긴다.
// 색 번짐 · 떠다니는 아이콘 · 기울임 없이 물건 하나만 둔다. 실제 크리에이터 사진이 나오면 이 자리를 바꾼다.
export function HeroIllustration() {
  return (
    <div
      aria-hidden
      className="reveal-on-load relative mx-auto flex h-72 w-full max-w-sm shrink-0 items-center justify-center lg:mx-0"
    >
      <div className="relative flex h-64 w-40 flex-col gap-3 rounded-3xl border border-neutral-300 bg-neutral-0 p-4">
        <div className="flex h-32 items-center justify-center rounded-card bg-accent-subtle text-accent">
          <Play size={36} strokeWidth={1.5} fill="currentColor" />
        </div>
        <div className="h-2 w-4/5 rounded-full bg-neutral-200" />
        <div className="h-2 w-1/2 rounded-full bg-neutral-200" />
      </div>
    </div>
  );
}
