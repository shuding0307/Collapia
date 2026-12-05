import { PageContainer } from '@/shared/ui';

// 공고 등록 화면을 준비하는 동안 보이는 자리표시 (움직임 없이 틀만).
export function JobCreateSkeleton() {
  return (
    <div aria-hidden>
      <PageContainer className="flex flex-col gap-6">
        <div className="h-8" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="flex flex-col gap-6">
            <div className="h-56 rounded-card border border-neutral-200 bg-neutral-0" />
            <div className="h-72 rounded-card border border-neutral-200 bg-neutral-0" />
          </div>
          <div className="hidden h-52 rounded-card border border-neutral-200 bg-neutral-0 lg:block" />
        </div>
      </PageContainer>
    </div>
  );
}
