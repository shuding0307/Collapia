// 쿼리를 읽는 동안 보이는 자리표시. 움직임 없이 틀만 보여준다.
export function JobListSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-4 md:gap-6">
      <div className="h-11 rounded-control border border-neutral-200 bg-neutral-0" />
      <div className="grid items-start gap-6 md:grid-cols-[18rem_minmax(0,1fr)]">
        <div className="hidden h-96 rounded-card border border-neutral-200 bg-neutral-0 md:block" />
        <div className="flex flex-col gap-3">
          {[0, 1, 2].map((index) => (
            <div key={index} className="h-32 rounded-card border border-neutral-200 bg-neutral-0" />
          ))}
        </div>
      </div>
    </div>
  );
}
