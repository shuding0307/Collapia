// 브랜드 목록을 준비하는 동안 보이는 자리표시 (움직임 없이 틀만).
export function BrandListSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-5">
      <div className="h-11 rounded-control border border-neutral-200 bg-neutral-0" />
      <div className="h-11" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="h-36 rounded-card border border-neutral-200 bg-neutral-0" />
        ))}
      </div>
    </div>
  );
}
