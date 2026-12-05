import { PageContainer } from '@/shared/ui';

// 지원 화면을 준비하는 동안 보이는 자리표시 (움직임 없이 틀만).
export function JobApplySkeleton() {
  return (
    <div aria-hidden>
      <PageContainer size="medium" className="flex flex-col gap-6">
        <div className="h-20" />
        <div className="h-40 rounded-card border border-neutral-200 bg-neutral-0" />
        <div className="h-72 rounded-card border border-neutral-200 bg-neutral-0" />
      </PageContainer>
    </div>
  );
}
