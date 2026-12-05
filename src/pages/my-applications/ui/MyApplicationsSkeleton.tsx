import { PageContainer } from '@/shared/ui';

// 지원 목록을 읽는 동안 보이는 자리표시 (움직임 없이 틀만).
export function MyApplicationsSkeleton() {
  return (
    <div aria-hidden>
      <PageContainer size="medium" className="flex flex-col gap-6">
        <div className="h-8" />
        <div className="h-9" />
        <div className="h-36 rounded-card border border-neutral-200 bg-neutral-0" />
        <div className="h-36 rounded-card border border-neutral-200 bg-neutral-0" />
      </PageContainer>
    </div>
  );
}
