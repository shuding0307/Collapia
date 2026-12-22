import { CircleCheck, Search, User } from 'lucide-react';

const CHECK_ROWS = ['w-full', 'w-4/5', 'w-11/12'];

// 히어로 오른쪽 장식 그림 (지원자 목록 창 · 체크 목록 · 돋보기). 정보가 없어 화면 낭독기에서는 숨긴다.
export function BrandHeroIllustration() {
  return (
    <div
      aria-hidden
      className="reveal-on-load relative mx-auto h-[280px] w-full max-w-[400px] shrink-0 lg:mx-0"
    >
      <div className="absolute top-2.5 left-10 h-50 w-[260px] overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-0">
        <div className="flex h-7 items-center gap-1.5 bg-accent px-3">
          {[0, 1, 2].map((dot) => (
            <span key={dot} className="size-1.5 rounded-full bg-neutral-0" />
          ))}
        </div>
        <div className="flex flex-col gap-4 p-4.5">
          {[
            { tone: 'bg-accent-subtle text-accent', bars: ['w-3/4', 'w-1/2'] },
            { tone: 'bg-neutral-100 text-neutral-400', bars: ['w-2/3', 'w-2/5'] },
          ].map(({ tone, bars }) => (
            <div key={tone} className="flex items-center gap-3">
              <span className={`flex size-11 items-center justify-center rounded-card ${tone}`}>
                <User size={24} strokeWidth={1.5} />
              </span>
              <div className="flex flex-1 flex-col gap-2">
                {bars.map((width) => (
                  <span key={width} className={`h-2 rounded-full bg-neutral-200 ${width}`} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="absolute top-20 right-0 flex w-[150px] flex-col gap-3.5 rounded-2xl border border-neutral-200 bg-neutral-0 p-4">
        {CHECK_ROWS.map((width) => (
          <div key={width} className="flex items-center gap-2">
            <CircleCheck size={18} strokeWidth={1.5} className="shrink-0 text-accent" />
            <span className={`h-2 rounded-full bg-neutral-200 ${width}`} />
          </div>
        ))}
      </div>
      <div className="absolute bottom-5 left-0 flex size-21 items-center justify-center rounded-full border border-neutral-200 bg-neutral-0 text-accent">
        <Search size={40} strokeWidth={1.5} />
      </div>
    </div>
  );
}
