import { PageContainer } from '@/shared/ui';

// 브랜드를 읽는 동안 보이는 자리표시 (움직임 없이 틀만).
export function BrandPageSkeleton() {
  return (
    <div aria-hidden>
      <PageContainer className="flex flex-col gap-6">
        <div className="h-72 rounded-card border border-neutral-200 bg-neutral-0" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="h-64 rounded-card border border-neutral-200 bg-neutral-0" />
          <div className="h-40 rounded-card border border-neutral-200 bg-neutral-0" />
        </div>
      </PageContainer>
    </div>
  );
}
