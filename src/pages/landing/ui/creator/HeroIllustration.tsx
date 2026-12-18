import { Camera, CircleDot, Heart, Play, type LucideIcon } from 'lucide-react';

const FLOATING: { icon: LucideIcon; className: string }[] = [
  { icon: Heart, className: 'top-10 left-6 size-13' },
  { icon: Camera, className: 'bottom-9 left-10 size-13' },
  { icon: CircleDot, className: 'top-[90px] right-5 size-12' },
];

// 히어로 오른쪽 장식 그림 (영상을 올린 휴대폰). 정보가 없어 화면 낭독기에서는 숨긴다.
// TODO: 실제 일러스트나 크리에이터 사진이 나오면 이 자리를 바꾼다.
export function HeroIllustration() {
  return (
    <div
      aria-hidden
      className="reveal-on-load relative mx-auto flex h-[280px] w-full max-w-[360px] shrink-0 items-center justify-center lg:mx-0"
    >
      <div className="absolute h-[260px] w-[300px] rounded-[50%] bg-brand-light/25" />
      <div className="relative flex h-60 w-[150px] -rotate-8 flex-col gap-2.5 rounded-3xl border border-neutral-200 bg-neutral-0 p-3.5">
        <div className="flex h-30 items-center justify-center rounded-card bg-accent-subtle text-accent">
          <Play size={36} strokeWidth={1.5} fill="currentColor" />
        </div>
        <div className="h-2 w-4/5 rounded-full bg-neutral-200" />
        <div className="h-2 w-1/2 rounded-full bg-neutral-200" />
      </div>
      {FLOATING.map(({ icon: Icon, className }) => (
        <div
          key={className}
          className={`absolute flex items-center justify-center rounded-card border border-neutral-200 bg-neutral-0 text-accent ${className}`}
        >
          <Icon size={24} strokeWidth={1.5} />
        </div>
      ))}
    </div>
  );
}
