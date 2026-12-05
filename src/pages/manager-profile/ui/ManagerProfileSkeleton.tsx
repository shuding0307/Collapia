import { PageContainer } from '@/shared/ui';

// 매니저를 읽는 동안 보이는 자리표시 (움직임 없이 틀만).
export function ManagerProfileSkeleton() {
  return (
    <div aria-hidden>
      <PageContainer className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="h-96 rounded-card border border-neutral-200 bg-neutral-0" />
        <div className="h-64 rounded-card border border-neutral-200 bg-neutral-0" />
      </PageContainer>
    </div>
  );
}
