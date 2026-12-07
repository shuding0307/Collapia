import { PageContainer } from '@/shared/ui';

// 프로필을 읽는 동안 보이는 자리표시 (움직임 없이 틀만).
export function CreatorProfileEditSkeleton() {
  return (
    <div aria-hidden>
      <PageContainer className="flex flex-col gap-6">
        <div className="h-8" />
        <div className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
          <div className="h-96 rounded-card border border-neutral-200 bg-neutral-0" />
          <div className="h-[32rem] rounded-card border border-neutral-200 bg-neutral-0" />
        </div>
      </PageContainer>
    </div>
  );
}
